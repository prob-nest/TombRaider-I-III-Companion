#ifndef PN_SCENE_MEMORY_H
#define PN_SCENE_MEMORY_H
#include "scene_model.h"
static int tr_scene_read_word(HANDLE h,TrModule exe,uintptr_t off){
 uint32_t v=0;
 return tr_read_at(h,exe,off,&v,sizeof(v))&&v<=65535?(int)v:-1;
}
static TrSceneSample tr_scene_read(HANDLE h,TrModule exe){
 TrSceneSample s={tr_scene_read_word(h,exe,tr_scene_flag_offset),
                  tr_scene_read_word(h,exe,tr_scene_mode_offset),
                  tr_scene_read_word(h,exe,tr_scene_level_offset)};
 return s;
}
#endif
