#ifndef CONTEXT_MEMORY_H
#define CONTEXT_MEMORY_H
#include "context_model.h"
static int tr_read_at(HANDLE h,TrModule m,uintptr_t off,void *out,size_t len){
 if(!m.base||off>m.size||len>m.size-off)return 0;
 SIZE_T got=0;return ReadProcessMemory(h,(LPCVOID)(m.base+off),out,len,&got)&&got==len;
}
static int tr_observe_chapter(HANDLE h,const TrModule m[4],int *id,int ptr[4]){
 uint8_t raw=255;*id=tr_read_at(h,m[0],tr_selector_offset,&raw,1)&&raw<3?raw+1:0;
 uintptr_t bases[3]={m[1].base,m[2].base,m[3].base};
 for(int i=0;i<4;i++){uint64_t p=0;ptr[i]=tr_read_at(h,m[0],tr_pointer_offsets[i],&p,8)?tr_classify_pointer(i,p,bases):0;}
 return tr_consensus(*id,ptr);
}
static int tr_read_air(HANDLE h,TrModule m,int chapter){
 if(chapter<1||chapter>3)return -1;
 uint16_t air=0;
 return tr_read_at(h,m,tr_air_offsets[chapter-1],&air,2)&&air<=1800?(int)air:-1;
}
#endif
