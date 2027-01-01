#ifndef PROBNEST_MEDKIT_LAYOUT_H
#define PROBNEST_MEDKIT_LAYOUT_H
#include <stdint.h>
#include <stddef.h>
#include <string.h>

/* Observations from user-provided desktop reports (2027-01-01):
   Each inventory uses parallel pointer and u16 quantity arrays. The first
   repeating pointer marks the observed end of the unique prefix, including
   after depletion. The exact active-count field has not been identified.
   Do not treat arbitrary data as a valid inventory. This is a conservative
   experimental reader for the previously matched Steam build. */
enum {TR_MED_SLOTS=23, TR_MED_PTR_BYTES=TR_MED_SLOTS*8,
      TR_MED_BLOCK_BYTES=TR_MED_PTR_BYTES+TR_MED_SLOTS*2};
typedef struct {uint32_t list,first,second,small,large,flare;} TrMedLayout;
typedef struct {int small,large,flares;} TrMedCounts;
static const TrMedLayout tr_med_layouts[3]={
 {0x11BD10,0x114940,0x10FC60,0x10AF80,0x10E2C0,0},
 {0x15A5F0,0x152120,0x14D440,0x1460F0,0x14A100,0x157240},
 {0x1B3930,0x1A9AC0,0x1A1AA0,0x19A750,0x19E760,0x1AF8B0}
};
static TrMedCounts tr_med_unknown(void){return (TrMedCounts){-1,-1,-1};}
static TrMedCounts tr_med_decode(const uint8_t bytes[TR_MED_BLOCK_BYTES],
                                  uint64_t base,uint64_t size,int chapter){
 if(chapter<1||chapter>3||!base||!size)return tr_med_unknown();
 const TrMedLayout *layout=&tr_med_layouts[chapter-1];
 uint32_t seen[TR_MED_SLOTS];
 unsigned n=0;int boundary=0;
 TrMedCounts out={0,0,layout->flare?0:-1};
 for(unsigned i=0;i<TR_MED_SLOTS;i++){
  uint64_t ptr=0;memcpy(&ptr,bytes+8*i,8);
  if(!ptr){
   /* NULL after the observed fixed prefix is a plausible termination.
      Require all remaining pointer cells to be NULL; never interpret
      a gap in a partially populated list as proof of absence. */
   for(unsigned j=i+1;j<TR_MED_SLOTS;j++){
    uint64_t tail=0;memcpy(&tail,bytes+8*j,8);
    if(tail)return tr_med_unknown();
   }
   boundary=1;break;
  }
  if(ptr<base||ptr-base>=size||ptr-base>UINT32_MAX)return tr_med_unknown();
  uint32_t id=(uint32_t)(ptr-base);
  if((i==0&&id!=layout->first)||(i==1&&id!=layout->second))return tr_med_unknown();
  int duplicate=0;for(unsigned j=0;j<n;j++)if(seen[j]==id){duplicate=1;break;}
  if(duplicate){boundary=1;break;}
  seen[n++]=id;
  if(id==layout->small||id==layout->large){
   uint16_t qty=0;memcpy(&qty,bytes+TR_MED_PTR_BYTES+2*i,2);
   if(qty>9999)return tr_med_unknown();
   if(id==layout->small)out.small=(int)qty;else out.large=(int)qty;
  }else if(layout->flare&&id==layout->flare){
   /* Actual quantity follows the item identity when the list is reordered.
      A bad flare count must not suppress otherwise valid medkits. */
   uint16_t qty=0;memcpy(&qty,bytes+TR_MED_PTR_BYTES+2*i,2);
   out.flares=qty<=9999?(int)qty:-1;
  }
 }
 if(!boundary||n<2)return tr_med_unknown();
 return out;
}
#endif
