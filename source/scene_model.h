#ifndef PN_SCENE_MODEL_H
#define PN_SCENE_MODEL_H
#include <stdint.h>
/* Stable across labelled samples from all three chapters, on the matched
   Steam build only. Semantics are empirical, not yet verified in all levels. */
enum {TR_SCENE_UNKNOWN=0,TR_SCENE_MENU=1,TR_SCENE_GAME=2};
static const uintptr_t tr_scene_flag_offset=0x38FAC0;
static const uintptr_t tr_scene_mode_offset=0x38F744;
static const uintptr_t tr_scene_level_offset=0x38F740;
typedef struct {int flag,mode,level;} TrSceneSample;
typedef struct {int chapter,last,streak;} TrSceneContext;
static inline int tr_scene_classify(TrSceneSample s){
 if(s.flag==1&&s.mode==0)return TR_SCENE_MENU;
 if(s.flag==0&&(s.mode==1||s.mode==2))return TR_SCENE_GAME;
 return TR_SCENE_UNKNOWN;
}
static inline int tr_scene_confirm(TrSceneContext *c,int chapter,int scene){
 if(chapter<1||chapter>3||scene<TR_SCENE_MENU||scene>TR_SCENE_GAME){
  *c=(TrSceneContext){0};return TR_SCENE_UNKNOWN;
 }
 if(c->chapter!=chapter||c->last!=scene){
  *c=(TrSceneContext){chapter,scene,1};return TR_SCENE_UNKNOWN;
 }
 if(c->streak<2)c->streak++;
 return c->streak>=2?scene:TR_SCENE_UNKNOWN;
}
static inline int tr_scene_same(TrSceneSample a,TrSceneSample b){
 return a.flag==b.flag&&a.mode==b.mode&&a.level==b.level;
}
#endif
