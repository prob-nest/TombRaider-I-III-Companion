#include <assert.h>
#include <stdio.h>
#include "context_model.h"
int main(void){
 int p[4]={1,1,1,1};TrContext c={0};
 assert(tr_consensus(1,p)==1);assert(tr_consensus(2,p)==0);
 assert(tr_confirm(&c,1)==0);assert(tr_confirm(&c,1)==1);
 assert(tr_confirm(&c,2)==0);assert(tr_confirm(&c,2)==2);
 assert(tr_confirm(&c,0)==0);assert(tr_confirm(&c,2)==0);assert(tr_confirm(&c,2)==2);
 uintptr_t bases[3]={0x10000000,0x20000000,0x30000000};
 for(unsigned n=0;n<4;n++)for(int k=0;k<3;k++)assert(tr_classify_pointer(n,bases[k]+tr_targets[n][k],bases)==k+1);
 assert(tr_classify_pointer(0,0,bases)==0);
 assert(tr_classify_pointer(0,bases[0]+tr_targets[0][0]+1,bases)==0);
 puts("PASS: pointer relocation, consensus and switch debounce");
}
