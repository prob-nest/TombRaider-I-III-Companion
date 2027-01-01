#include <stdint.h>
#include <stddef.h>
#include <string.h>
#include <assert.h>
#include <stdio.h>
typedef void *HANDLE;
typedef struct {uintptr_t base; unsigned size; int id;} TrModule;
static TrModule module(int id){return (TrModule){0x10000000u,0x600000u,id};}
static uint32_t magnum,shotgun,uzi;
static int unavailable,clip_unavailable;
static uint32_t harpoon=4940,reserve=4936,loaded=4;
static uint16_t active_weapon=7;
static uint32_t tr3_ammo[7]={925,686,838,992,984,979,767};
static int tr_read_at(HANDLE h,TrModule m,uintptr_t off,void *out,size_t n){
 (void)h;(void)m;
 if(((m.id==2&&off==0x165024)||(m.id==3&&off==0x1BE834))&&n==8){
  if(clip_unavailable)return 0;
  uint32_t pair[2]={reserve,loaded};memcpy(out,pair,n);return 1;
 }
 uint32_t v=0;
 if(off==0x33EA28)v=magnum;
 else if(off==0x33EA38){if(unavailable)return 0;v=shotgun;}
 else if(off==0x33EA30)v=uzi;
 else if(off==0x37CB50)v=3896;
 else if(off==0x37CB78)v=4631;
 else if(off==0x37CB68)v=4970;
 else if(off==0x37CB60)v=harpoon;
 else if(off==0x37CB58)v=500;
 else if((m.id==2&&(off==0x37CA04||off==0x37CA06))||(m.id==3&&(off==0x3D6924||off==0x3D6926)))v=active_weapon;
 else if(m.id==3&&off>=0x3D6A68&&off<=0x3D6A98&&(off-0x3D6A68)%8==0)v=tr3_ammo[(off-0x3D6A68)/8];
 else if(n!=2)return 0;
 memcpy(out,&v,n);return 1;
}
#include "inventory_memory.h"
int main(void){
 const uint32_t raw[]={422,398,332,248,212,176,2,0};
 const int shown[]={70,66,55,41,35,29,0,0};
 const uint32_t mg[]={500,446,408,322,224,0};
 uzi=4896;
 for(size_t i=0;i<sizeof(raw)/sizeof(*raw);++i){
  shotgun=raw[i];magnum=mg[i%6];
  TrInventory v=tr_read_inventory(NULL,module(1),1);
  assert(v.shotgun==shown[i]&&v.magnum==(int)magnum&&v.uzi==4896);
 }
 unavailable=1;assert(tr_read_inventory(NULL,module(1),1).shotgun==-1);
 TrInventory tr2=tr_read_inventory(NULL,module(2),2);
 assert(tr2.magnum==-1&&tr2.uzi==3896&&tr2.m16==4631&&tr2.grenade==4970&&tr2.harpoon==4940&&tr2.shotgun==83);
 assert(tr_read_inventory(NULL,module(3),3).magnum==-1);
 const uint32_t clip[]={4,3,2,1,4,3,0};
 const uint32_t res[]={4932,4932,4932,4932,4928,4928,0};
 for(size_t i=0;i<sizeof(clip)/sizeof(*clip);i++){
  loaded=clip[i];reserve=res[i];harpoon=loaded+reserve;
  TrInventory v=tr_read_inventory(NULL,module(2),2);
  assert(v.harpoon==(int)harpoon&&v.harpoon_reserve==(int)reserve&&v.harpoon_loaded==(int)loaded);
 }
 harpoon=99;assert(tr_read_inventory(NULL,module(2),2).harpoon_loaded==-1);
 loaded=5;reserve=94;assert(tr_read_inventory(NULL,module(2),2).harpoon_loaded==-1);
 loaded=4;reserve=95;clip_unavailable=1;assert(tr_read_inventory(NULL,module(2),2).harpoon_reserve==-1);
 clip_unavailable=0;active_weapon=1;assert(tr_read_inventory(NULL,module(2),2).harpoon_loaded==-1);
 active_weapon=8;
 TrInventory tr3=tr_read_inventory(NULL,module(3),3);
 assert(tr3.desert_eagle==925&&tr3.uzi==686&&tr3.shotgun==139&&tr3.harpoon==992&&tr3.rocket==984&&tr3.grenade==979&&tr3.mp5==767);
 assert(tr3.m16==-1&&tr3.magnum==-1&&tr3.automatic==-1);
 const uint32_t raw3[]={1000,964,910,838,0};
 const int shown3[]={166,160,151,139,0};
 for(size_t i=0;i<5;i++){tr3_ammo[2]=raw3[i];assert(tr_read_inventory(NULL,module(3),3).shotgun==shown3[i]);}
 const uint32_t clip3[]={4,2,1,4,3,4,0};
 const uint32_t res3[]={996,996,996,992,992,988,0};
 for(size_t i=0;i<7;i++){
  loaded=clip3[i];reserve=res3[i];tr3_ammo[3]=loaded+reserve;
  TrInventory v=tr_read_inventory(NULL,module(3),3);
  assert(v.harpoon==(int)tr3_ammo[3]&&v.harpoon_reserve==(int)reserve&&v.harpoon_loaded==(int)loaded);
 }
 tr3_ammo[3]=99;assert(tr_read_inventory(NULL,module(3),3).harpoon_loaded==-1);
 loaded=4;reserve=95;clip_unavailable=1;assert(tr_read_inventory(NULL,module(3),3).harpoon_loaded==-1);
 clip_unavailable=0;active_weapon=7;assert(tr_read_inventory(NULL,module(3),3).harpoon_loaded==-1);
 puts("PASS: TR I/II/III recorded ammo, both clips and reloads, zero, failed read, chapter isolation");
}
