#ifndef TR_HEALTH_OFFSETS_H
#define TR_HEALTH_OFFSETS_H
#include <stdint.h>
#include <windows.h>
#include <tlhelp32.h>
#include <wchar.h>
/* Observed on matching Steam Windows binaries, 2026-12-30. */
static const uintptr_t tr_exe_offsets[3]={0xABA6796u,0xAD70506u,0xAD67D8Eu};
static const uintptr_t tr_dll_offsets[3]={0x126AA8u,0x15CFD8u,0x1B6358u};
static const wchar_t *const tr_modules[4]={L"tomb123.exe",L"tomb1.dll",L"tomb2.dll",L"tomb3.dll"};
typedef struct{uintptr_t base;DWORD size;} TrModule;
static int tr_get_modules(DWORD pid,TrModule modules[4]){for(int j=0;j<4;j++){modules[j].base=0;modules[j].size=0;}HANDLE s=CreateToolhelp32Snapshot(TH32CS_SNAPMODULE|TH32CS_SNAPMODULE32,pid);if(s==INVALID_HANDLE_VALUE)return 0;MODULEENTRY32W e;ZeroMemory(&e,sizeof(e));e.dwSize=sizeof(e);int count=0;if(Module32FirstW(s,&e)){do{for(int j=0;j<4;j++)if(!_wcsicmp(e.szModule,tr_modules[j])){if(!modules[j].base)count++;modules[j].base=(uintptr_t)e.modBaseAddr;modules[j].size=e.modBaseSize;}}while(Module32NextW(s,&e));}CloseHandle(s);return count;}
static int tr_read_health(HANDLE h,TrModule module,uintptr_t off){if(!module.base||off>module.size||module.size-off<2)return -1;uint16_t val;SIZE_T read=0;if(!ReadProcessMemory(h,(LPCVOID)(module.base+off),&val,2,&read)||read!=2||val>1000)return -1;return (int)val;}
#endif
