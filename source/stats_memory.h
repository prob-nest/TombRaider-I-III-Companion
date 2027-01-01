#ifndef TR_STATS_MEMORY_H
#define TR_STATS_MEMORY_H
/* TR I stats verified on desktop. Totals deliberately left unknown. */
typedef struct {int kills,pickups,pickups_total,secrets,secrets_total,seconds,raw_timer,raw_mask;} TrStats;
static TrStats tr_stats_unknown(void){return (TrStats){-1,-1,-1,-1,-1,-1,-1,-1};}
static int tr_stats_read(HANDLE h,TrModule m,uintptr_t off,unsigned width,uint32_t max){
 uint32_t v=0;return tr_read_at(h,m,off,&v,width)&&v<=max?(int)v:-1;
}
static unsigned tr_stats_bits(uint32_t v){unsigned n=0;while(v){v&=v-1;n++;}return n;}
static TrStats tr_stats_observe(HANDLE h,TrModule m,int chapter){
 TrStats s=tr_stats_unknown();if(chapter!=1)return s;
 s.kills=tr_stats_read(h,m,0x4F4BDC,4,1000000);
 s.pickups=tr_stats_read(h,m,0x4F4BE6,1,255);
 /* The preliminary pickup-total address varied during gameplay. Do not publish it. */
 s.raw_mask=tr_stats_read(h,m,0x4F4BE4,2,65535);
 if(s.raw_mask>=0)s.secrets=(int)tr_stats_bits((uint32_t)s.raw_mask);
 s.raw_timer=tr_stats_read(h,m,0x4F4BD0,4,0x7fffffffu);
 if(s.raw_timer>=0)s.seconds=s.raw_timer/30;
 return s;
}
#endif
