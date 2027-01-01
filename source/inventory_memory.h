#ifndef INVENTORY_MEMORY_H
#define INVENTORY_MEMORY_H
#include "medkit_layout.h"
/* TR I/II/III offsets observed in desktop tests on the matching Steam build. */
typedef struct{int small,large,flares,automatic,shotgun,uzi,magnum,m16,grenade,desert_eagle,mp5,rocket,harpoon,harpoon_reserve,harpoon_loaded,weapon,state,request,last;} TrInventory;
static TrInventory tr_inv_unknown(void){return (TrInventory){-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1};}
static int tr_inv_word(HANDLE h,TrModule m,uintptr_t off,unsigned max){
 uint16_t v=0;return tr_read_at(h,m,off,&v,sizeof(v))&&v<=max?(int)v:-1;
}
static int tr_inv_ammo(HANDLE h,TrModule m,uintptr_t off){
 uint32_t v=0;return tr_read_at(h,m,off,&v,sizeof(v))&&v<=1000000?(int)v:-1;
}
/* TR II/III: adjacent HUD fields, verified against the independent total.
   If a HUD value is stale or a shot occurs between reads, expose only total. */
static void tr_read_harpoon_clip(HANDLE h,TrModule m,TrInventory *v,int weapon,uintptr_t pair_off,uintptr_t total_off){
 if(v->weapon!=weapon||v->request!=weapon||v->harpoon<0)return;
 uint32_t pair[2]={0};
 if(tr_read_at(h,m,pair_off,pair,sizeof(pair))&&pair[0]<=1000000&&pair[1]<=4&&
    pair[0]+pair[1]==(uint32_t)v->harpoon&&tr_inv_ammo(h,m,total_off)==v->harpoon){
  v->harpoon_reserve=(int)pair[0];v->harpoon_loaded=(int)pair[1];
 }
}
/* Read both parallel arrays as a single bounded block; require two
   identical snapshots to avoid a mixed view while inventory changes. */
static TrMedCounts tr_read_medkits(HANDLE h,TrModule m,int chapter){
 if(chapter<1||chapter>3)return tr_med_unknown();
 uint8_t a[TR_MED_BLOCK_BYTES],b[TR_MED_BLOCK_BYTES];
 uint32_t off=tr_med_layouts[chapter-1].list;
 if(!tr_read_at(h,m,off,a,sizeof(a))||!tr_read_at(h,m,off,b,sizeof(b))||
    memcmp(a,b,sizeof(a)))return tr_med_unknown();
 return tr_med_decode(a,(uint64_t)m.base,(uint64_t)m.size,chapter);
}
static TrInventory tr_read_inventory(HANDLE h,TrModule m,int chapter){
 TrInventory v=tr_inv_unknown();
 TrMedCounts meds=tr_read_medkits(h,m,chapter);v.small=meds.small;v.large=meds.large;v.flares=meds.flares;
 if(chapter==1){
  /* Direct monitor: IDs 1 pistols, 2 Magnum, 3 Uzi, 4 shotgun; status 0/2/3/4. */
  v.state=tr_inv_word(h,m,0x33E8E2,64);v.weapon=tr_inv_word(h,m,0x33E8E4,64);
  v.request=tr_inv_word(h,m,0x33E8E6,64);
  /* Three samples (2636/2538/2440), unique DLL match: raw equals HUD. */
  v.uzi=tr_inv_ammo(h,m,0x33EA30);
  /* Arsenal v0.2: Magnum 500/446/408/322/224/0, direct u32. */
  v.magnum=tr_inv_ammo(h,m,0x33EA28);
  /* Six matched shotgun samples: 422/398/332/248/212/176
     -> 70/66/55/41/35/29. Raw 2 also observed after depletion.
     Integer division is exact for observed samples; allow other remainders. */
  int pellets=tr_inv_ammo(h,m,0x33EA38);
  if(pellets>=0)v.shotgun=pellets/6;
  return v;
 }
 if(chapter==3){
  /* Weapon IDs 1-8 confirmed with desktop arsenal v0.5. */
  v.state=tr_inv_word(h,m,0x3D6922,64);v.weapon=tr_inv_word(h,m,0x3D6924,64);
  v.request=tr_inv_word(h,m,0x3D6926,64);v.last=tr_inv_word(h,m,0x3D6928,64);
  /* TR III: exact u32 matches; shotgun raw 1000/964/910/838 -> 166/160/151/139. */
  v.desert_eagle=tr_inv_ammo(h,m,0x3D6A68);
  v.uzi=tr_inv_ammo(h,m,0x3D6A70);
  int pellets=tr_inv_ammo(h,m,0x3D6A78);
  if(pellets>=0)v.shotgun=pellets/6;
  v.harpoon=tr_inv_ammo(h,m,0x3D6A80);
  v.rocket=tr_inv_ammo(h,m,0x3D6A88);
  v.grenade=tr_inv_ammo(h,m,0x3D6A90);
  v.mp5=tr_inv_ammo(h,m,0x3D6A98);
  tr_read_harpoon_clip(h,m,&v,8,0x1BE834,0x3D6A80);
  return v;
 }
 if(chapter!=2)return v;
 v.automatic=tr_inv_ammo(h,m,0x37CB48);
 /* Arsenal v0.2 TR II: direct u32, confirmed against HUD in 4-6 samples. */
 v.uzi=tr_inv_ammo(h,m,0x37CB50);
 v.m16=tr_inv_ammo(h,m,0x37CB78);
 v.grenade=tr_inv_ammo(h,m,0x37CB68);
 v.harpoon=tr_inv_ammo(h,m,0x37CB60); /* combined: reserve + loaded */
 /* Four samples: displayed shells 8/7/6/5, raw counter 48/42/36/30. */
 int pellets=tr_inv_ammo(h,m,0x37CB58);
 /* Nonzero remainder observed in TR II cheat inventory (raw 500);
    floor conversion matches TR I/III. TR II remainder case needs HUD check. */
 if(pellets>=0)v.shotgun=pellets/6;
 v.state=tr_inv_word(h,m,0x37CA02,64);v.weapon=tr_inv_word(h,m,0x37CA04,64);
 v.request=tr_inv_word(h,m,0x37CA06,64);v.last=tr_inv_word(h,m,0x37CA08,64);
 tr_read_harpoon_clip(h,m,&v,7,0x165024,0x37CB60);
 return v;
}
#endif
