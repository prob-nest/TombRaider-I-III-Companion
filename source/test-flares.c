#include <stdio.h>
#include <assert.h>
#include <stdint.h>
#include <stddef.h>
#include <string.h>
typedef void *HANDLE;
typedef struct {uintptr_t base; unsigned size; int id;} TrModule;
#include "medkit_layout.h"
typedef struct {int chapter,flares;uint32_t ptr[TR_MED_SLOTS];uint16_t qty[TR_MED_SLOTS];} FlareReplay;
#include "flare_replay.h"
static uint8_t bytes[TR_MED_BLOCK_BYTES];
static int read_count,unstable;
static uint16_t weapon,state;
static int tr_read_at(HANDLE h,TrModule m,uintptr_t off,void *out,size_t n){
 (void)h;
 if(off==tr_med_layouts[m.id-1].list&&n==sizeof(bytes)){
  memcpy(out,bytes,n);
  if(unstable&&++read_count%2==0)((uint8_t*)out)[2]^=1;
  return 1;
 }
 if(n==2){
  uint16_t v=0;
  if(off==0x37CA04||off==0x37CA06||off==0x3D6924||off==0x3D6926)v=weapon;
  if(off==0x37CA02||off==0x3D6922)v=state;
  memcpy(out,&v,n);return 1;
 }
 if(n==4){uint32_t v=0;memcpy(out,&v,n);return 1;}
 return 0;
}
#include "inventory_memory.h"
static TrModule pack(const FlareReplay *r,uintptr_t base){
 memset(bytes,0,sizeof(bytes));
 for(unsigned i=0;i<TR_MED_SLOTS;i++){
  uint64_t p=r->ptr[i]?base+r->ptr[i]:0;
  memcpy(bytes+i*8,&p,8);memcpy(bytes+TR_MED_PTR_BYTES+i*2,r->qty+i,2);
 }
 return (TrModule){base,0x600000,r->chapter};
}
int main(void){
 unsigned n=sizeof(flare_samples)/sizeof(*flare_samples);assert(n==18);
 for(unsigned i=0;i<n;i++){
  const FlareReplay *r=&flare_samples[i];TrModule m=pack(r,0x7ff900000000ull+i*0x1000000);
  weapon=r->chapter==2?8:9;state=0;
  TrInventory v=tr_read_inventory(NULL,m,r->chapter);
  assert(v.flares==r->flares&&v.weapon==weapon);
  assert(v.small==(r->chapter==2?2:46)&&v.large==(r->chapter==2?2:47));
 }
 /* Item moves to a different position; absence and stale duplicate tail.
    Neither raw slot indices nor quantities after termination are trusted. */
 FlareReplay r={.chapter=2,.ptr={0x152120,0x14D440,0x157240,0x14A100,0x1460F0,0x1460F0},.qty={1,1,7,2,3,3}};
 TrModule m=pack(&r,0x10000000);TrInventory v=tr_read_inventory(NULL,m,2);assert(v.flares==7&&v.small==3&&v.large==2);
 r.qty[2]=0;m=pack(&r,0x10000000);assert(tr_read_inventory(NULL,m,2).flares==0);
 r.qty[2]=10000;m=pack(&r,0x10000000);v=tr_read_inventory(NULL,m,2);assert(v.flares==-1&&v.small==3&&v.large==2);
 r.ptr[2]=0x14D440;r.ptr[3]=0x157240;r.qty[3]=123;m=pack(&r,0x10000000);assert(tr_read_inventory(NULL,m,2).flares==0);
 unstable=1;read_count=0;assert(tr_read_inventory(NULL,m,2).flares==-1);unstable=0;
 FlareReplay tr1={.chapter=1,.ptr={0x114940,0x10FC60,0x10AF80,0x10E2C0},.qty={1,1,1,2}};
 m=pack(&tr1,0x10000000);v=tr_read_inventory(NULL,m,1);assert(v.flares==-1&&v.small==1&&v.large==2);
 puts("PASS: 18 recorded flare snapshots, TR II/III IDs, relocated slots, zero, stale tail, inconsistent read, invalid count and TR I isolation");
}
