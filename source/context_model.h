#ifndef CONTEXT_MODEL_H
#define CONTEXT_MODEL_H
#include <stdint.h>
static const uintptr_t tr_selector_offset=0xF0438;
static const uintptr_t tr_pointer_offsets[4]={0xC6A3430,0xC6A3538,0xC6A3540,0xC6A3548};
static const uintptr_t tr_targets[4][3]={
 {0x314340,0x352460,0x398360},{0x2FF620,0x33D740,0x383640},
 {0x2FFE60,0x33DF80,0x383E80},{0x2FF3A0,0x33D4C0,0x3833C0}
};
static const uintptr_t tr_air_offsets[3]={0x33E8F6,0x37CA16,0x3D6936};
typedef struct {int last,streak;} TrContext;
static int tr_consensus(int id,const int ptr[4]){
 if(id<1||id>3)return 0;
 for(int k=0;k<4;k++)if(ptr[k]!=id)return 0;
 return id;
}
/* Unknown immediately on disagreement; require two matching observations on switching. */
static int tr_confirm(TrContext *ctx,int sample){
 if(sample<1||sample>3){ctx->last=0;ctx->streak=0;return 0;}
 if(sample!=ctx->last){ctx->last=sample;ctx->streak=1;return 0;}
 if(ctx->streak<2)ctx->streak++;
 return ctx->streak>=2?sample:0;
}
static int tr_classify_pointer(unsigned n,uint64_t p,const uintptr_t bases[3]){
 if(n>=4||!p)return 0;
 for(int i=0;i<3;i++)if(bases[i]&&p==bases[i]+tr_targets[n][i])return i+1;
 return 0;
}
#endif
