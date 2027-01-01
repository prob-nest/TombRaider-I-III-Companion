#include <stdio.h>
#include <assert.h>
#include "scene_model.h"
#include "scene_replay.h"
int main(void){
 TrSceneContext c={0};
 for(unsigned i=0;i<sizeof(replay)/sizeof(replay[0]);i++){
  assert(tr_scene_classify(replay[i].sample)==replay[i].scene);
  assert(tr_scene_confirm(&c,replay[i].chapter,replay[i].scene)==0);
  assert(tr_scene_confirm(&c,replay[i].chapter,replay[i].scene)==replay[i].scene);
 }
 assert(tr_scene_classify((TrSceneSample){1,2,63})==0);
 assert(tr_scene_classify((TrSceneSample){0,0,63})==0);
 assert(tr_scene_classify((TrSceneSample){-1,2,1})==0);
 assert(tr_scene_classify((TrSceneSample){0,3,1})==0);
 assert(tr_scene_confirm(&c,3,0)==0);
 assert(tr_scene_confirm(&c,3,2)==0);
 assert(tr_scene_confirm(&c,3,2)==2);
 assert(tr_scene_confirm(&c,2,2)==0);
 assert(tr_scene_confirm(&c,2,2)==2);
 assert(!tr_scene_same((TrSceneSample){1,0,63},(TrSceneSample){0,2,1}));
 puts("PASS: 6 recorded scene groups (12 labelled samples), chapter/scene switching, unknown and disagreement");
}
