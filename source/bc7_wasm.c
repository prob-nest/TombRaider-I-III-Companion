/* Software DDS BC7 decoder wrapper. Assets are read from the user's game
   installation, never embedded in the companion. */
#include <stdint.h>
#define BCDEC_IMPLEMENTATION
#include "bcdec.h"
#define MAX_DIM 2048
static _Alignas(16) uint8_t input[MAX_DIM*MAX_DIM];
static _Alignas(16) uint8_t output[MAX_DIM*MAX_DIM*4];
__attribute__((export_name("input_ptr"))) uint8_t *input_ptr(void){return input;}
__attribute__((export_name("output_ptr"))) uint8_t *output_ptr(void){return output;}
__attribute__((export_name("decode"))) int decode(unsigned w,unsigned h){
 if(!w||!h||w>MAX_DIM||h>MAX_DIM||(w&3)||(h&3))return 0;
 for(unsigned y=0;y<h;y+=4)for(unsigned x=0;x<w;x+=4){
  const uint8_t *b=input+((y/4)*(w/4)+x/4)*16;
  bcdec_bc7(b,output+((y*w+x)*4),w*4);
 }
 return 1;
}
