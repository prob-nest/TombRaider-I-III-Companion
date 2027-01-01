#include <stdio.h>
#include <assert.h>
#include "medkit_layout.h"
typedef struct{int chapter,small,large;uint32_t ptr[TR_MED_SLOTS];uint16_t qty[TR_MED_SLOTS];} Replay;
#include "medkit_replay.h"
static void pack(uint8_t buf[TR_MED_BLOCK_BYTES],const Replay *r,uint64_t base){
 memset(buf,0,TR_MED_BLOCK_BYTES);
 for(unsigned i=0;i<TR_MED_SLOTS;i++){
  uint64_t p=r->ptr[i]?base+r->ptr[i]:0;
  memcpy(buf+i*8,&p,8);memcpy(buf+TR_MED_PTR_BYTES+i*2,&r->qty[i],2);
 }
}
static void unknown(TrMedCounts c){assert(c.small==-1&&c.large==-1);}
int main(void){
 uint8_t buf[TR_MED_BLOCK_BYTES];uint64_t base=0x7ff900000000ull,size=0x600000;
 unsigned n=sizeof(samples)/sizeof(*samples);
 assert(n==18);
 for(unsigned i=0;i<n;i++){
  pack(buf,&samples[i],base+i*0x1000000);
  TrMedCounts c=tr_med_decode(buf,base+i*0x1000000,size,samples[i].chapter);
  assert(c.small==samples[i].small&&c.large==samples[i].large);
 }
 /* Observed TR1 depleted state with stale large/small quantities beyond
    the first duplicate. Explicitly ensure they are never used. */
 pack(buf,&samples[10],base);
 TrMedCounts c=tr_med_decode(buf,base,size,1);assert(c.small==0&&c.large==0);
 /* Invalid prefix, out-of-module pointer, excessive quantity, gap,
    wrong chapter, and no trustworthy boundary. */
 pack(buf,&samples[0],base);uint64_t bad=base+size+1;memcpy(buf+2*8,&bad,8);
 unknown(tr_med_decode(buf,base,size,2));
 pack(buf,&samples[0],base);uint16_t excessive=10000;memcpy(buf+TR_MED_PTR_BYTES+10*2,&excessive,2);
 unknown(tr_med_decode(buf,base,size,2));
 pack(buf,&samples[0],base);memset(buf+2*8,0,8);unknown(tr_med_decode(buf,base,size,2));
 pack(buf,&samples[0],base);unknown(tr_med_decode(buf,base,size,3));
 memset(buf,0,sizeof(buf));unknown(tr_med_decode(buf,base,size,1));
 Replay full={.chapter=2,.ptr={0x152120,0x14D440}};
 for(unsigned i=2;i<TR_MED_SLOTS;i++)full.ptr[i]=0x10000+i*16;
 pack(buf,&full,base);unknown(tr_med_decode(buf,base,size,2));
 /* Clear null-terminated list: no medkits. */
 Replay empty={.chapter=2,.ptr={0x152120,0x14D440},.qty={1,1}};
 pack(buf,&empty,base);c=tr_med_decode(buf,base,size,2);assert(c.small==0&&c.large==0);
 printf("PASS: %u/18 recorded medkit states; relocations, zero, stale tail and invalid structure.\n",n);
}
