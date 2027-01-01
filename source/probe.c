#define WIN32_LEAN_AND_MEAN
#ifndef _WIN32_WINNT
#define _WIN32_WINNT 0x0601
#endif
#include <winsock2.h>
#include <windows.h>
#include <tlhelp32.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <wchar.h>
#include <string.h>
#include "health_offsets.h"
#include "context_memory.h"
#include "scene_memory.h"
#include "inventory_memory.h"
#include "stats_memory.h"

/* A read-only companion launcher. Starts the unmodified game, observes the
   child process module list, and sends authenticated status over loopback. */
static wchar_t exe[32768], cwd[32768], cmd[32768];
static const wchar_t *tail(const wchar_t *s) {
    if (*s == L'"') { ++s; while (*s && *s != L'"') ++s; if (*s) ++s; }
    else { while (*s && *s != L' ' && *s != L'\t') ++s; }
    while (*s == L' ' || *s == L'\t') ++s;
    return s;
}
static int launch(PROCESS_INFORMATION *pi) {
    DWORD n=GetModuleFileNameW(NULL,cwd,32768); if(!n||n>=32768)return 0;
    wchar_t *slash=wcsrchr(cwd,L'\\'); if(!slash)return 0; *slash=0;
    const wchar_t *suffix=L"\\tomb123.exe"; const wchar_t *args=tail(GetCommandLineW());
    if(wcslen(cwd)+wcslen(suffix)+1>=32768)return 0;
    wcscpy(exe,cwd); wcscat(exe,suffix);
    if(wcslen(exe)+wcslen(args)+5>=32768)return 0;
    wcscpy(cmd,L"\"");wcscat(cmd,exe);wcscat(cmd,L"\"");if(*args){wcscat(cmd,L" ");wcscat(cmd,args);}
    STARTUPINFOW si;ZeroMemory(&si,sizeof(si));si.cb=sizeof(si);ZeroMemory(pi,sizeof(*pi));
    return CreateProcessW(exe,cmd,NULL,NULL,FALSE,0,NULL,cwd,&si,pi)!=0;
}
static SOCKET connect_local(unsigned short port) {
    SOCKET s=socket(AF_INET,SOCK_STREAM,IPPROTO_TCP); if(s==INVALID_SOCKET)return s;
    u_long nb=1; if(ioctlsocket(s,FIONBIO,&nb)==SOCKET_ERROR){closesocket(s);return INVALID_SOCKET;}
    struct sockaddr_in addr;memset(&addr,0,sizeof(addr));addr.sin_family=AF_INET;addr.sin_port=htons(port);addr.sin_addr.s_addr=htonl(INADDR_LOOPBACK);
    if(connect(s,(struct sockaddr *)&addr,sizeof(addr))==SOCKET_ERROR){
        int e=WSAGetLastError();if(e!=WSAEWOULDBLOCK&&e!=WSAEINPROGRESS){closesocket(s);return INVALID_SOCKET;}
        fd_set wr,ex;FD_ZERO(&wr);FD_ZERO(&ex);FD_SET(s,&wr);FD_SET(s,&ex);struct timeval tv={0,200000};
        if(select(0,NULL,&wr,&ex,&tv)<=0||!FD_ISSET(s,&wr)||FD_ISSET(s,&ex)){closesocket(s);return INVALID_SOCKET;}
        int err=0,len=sizeof(err);if(getsockopt(s,SOL_SOCKET,SO_ERROR,(char *)&err,&len)||err){closesocket(s);return INVALID_SOCKET;}
    }
    return s;
}
static int send_line(SOCKET s,const char *line){int n=(int)strlen(line);return send(s,line,n,0)==n;}
int main(void){
    PROCESS_INFORMATION pi;if(!launch(&pi)){MessageBoxW(NULL,L"Impossibile avviare tomb123.exe. Disattiva il companion e riprova.",L"Prob Nest - Health",MB_OK|MB_ICONERROR);return 1;}
    CloseHandle(pi.hThread);
    char token[260],porttext[16];DWORD tn=GetEnvironmentVariableA("DROIDDECK_COMPANION_TOKEN",token,sizeof(token)-2),pn=GetEnvironmentVariableA("DROIDDECK_COMPANION_PORT",porttext,sizeof(porttext));
    int port=(pn&&pn<sizeof(porttext))?atoi(porttext):0;int enabled=tn>0&&tn<sizeof(token)-2&&port>=1024&&port<=65535&&strchr(token,'\r')==NULL&&strchr(token,'\n')==NULL;
    WSADATA wd;int started=enabled&&WSAStartup(MAKEWORD(2,2),&wd)==0;
    if(started){token[tn]='\n';token[tn+1]='\0';}
    SOCKET s=INVALID_SOCKET;unsigned seq=0, ticks=0;TrModule modules[4]={{0}};TrContext context={0};TrSceneContext scene_context={0};
    while(WaitForSingleObject(pi.hProcess,0)==WAIT_TIMEOUT){
        if(started){
            if(s==INVALID_SOCKET){s=connect_local((unsigned short)port);if(s!=INVALID_SOCKET&&!send_line(s,token)){closesocket(s);s=INVALID_SOCKET;}}
            if(s!=INVALID_SOCKET){
                if(ticks++%20==0 || !modules[1].base || !modules[2].base || !modules[3].base)
                    tr_get_modules(pi.dwProcessId,modules);
                int id=0,ptr[4]={0};
                int sample=tr_observe_chapter(pi.hProcess,modules,&id,ptr);
                int active=tr_confirm(&context,sample),health=-1,air=-1;
                TrInventory inv=tr_inv_unknown();TrStats stats=tr_stats_unknown();
                TrSceneSample scene_sample=tr_scene_read(pi.hProcess,modules[0]);
                int scene=tr_scene_confirm(&scene_context,active,tr_scene_classify(scene_sample));
                if(active&&scene==TR_SCENE_GAME){
                    health=tr_read_health(pi.hProcess,modules[active],tr_dll_offsets[active-1]);
                    air=tr_read_air(pi.hProcess,modules[active],active);
                    inv=tr_read_inventory(pi.hProcess,modules[active],active);
                    stats=tr_stats_observe(pi.hProcess,modules[active],active);
                }
                /* Never expose stale level values during menu/loading/chapter switches. */
                if(active){
                    int recheck=tr_observe_chapter(pi.hProcess,modules,&id,ptr);
                    TrSceneSample again=tr_scene_read(pi.hProcess,modules[0]);
                    if(recheck!=active||!tr_scene_same(scene_sample,again)){
                        if(recheck!=active){active=0;tr_confirm(&context,0);}
                        scene=TR_SCENE_UNKNOWN;health=-1;air=-1;
                        inv=tr_inv_unknown();stats=tr_stats_unknown();
                        tr_scene_confirm(&scene_context,0,0);
                        scene_sample=again;
                    }
                }
                char line[896];
                snprintf(line,sizeof(line),"{\"type\":\"hud\",\"seq\":%u,\"pid\":%lu,\"chapter\":%d,\"scene\":%d,\"sceneFlag\":%d,\"sceneMode\":%d,\"sceneLevel\":%d,\"health\":%d,\"air\":%d,\"id\":%d,\"ptr\":[%d,%d,%d,%d],\"inv\":{\"small\":%d,\"large\":%d,\"flares\":%d,\"automatic\":%d,\"shotgun\":%d,\"uzi\":%d,\"magnum\":%d,\"m16\":%d,\"grenade\":%d,\"desertEagle\":%d,\"mp5\":%d,\"rocket\":%d,\"harpoon\":%d,\"harpoonReserve\":%d,\"harpoonLoaded\":%d,\"weapon\":%d,\"state\":%d,\"request\":%d,\"last\":%d},\"stats\":{\"kills\":%d,\"pickups\":%d,\"pickupsTotal\":%d,\"secrets\":%d,\"secretsTotal\":%d,\"seconds\":%d}}\n",++seq,(unsigned long)pi.dwProcessId,active,scene,scene_sample.flag,scene_sample.mode,scene_sample.level,health,air,id,ptr[0],ptr[1],ptr[2],ptr[3],inv.small,inv.large,inv.flares,inv.automatic,inv.shotgun,inv.uzi,inv.magnum,inv.m16,inv.grenade,inv.desert_eagle,inv.mp5,inv.rocket,inv.harpoon,inv.harpoon_reserve,inv.harpoon_loaded,inv.weapon,inv.state,inv.request,inv.last,stats.kills,stats.pickups,stats.pickups_total,stats.secrets,stats.secrets_total,stats.seconds);
                if(!send_line(s,line)){closesocket(s);s=INVALID_SOCKET;}
            }
        }
        if(WaitForSingleObject(pi.hProcess,250)!=WAIT_TIMEOUT)break;
    }
    if(s!=INVALID_SOCKET)closesocket(s);if(started)WSACleanup();DWORD code=1;GetExitCodeProcess(pi.hProcess,&code);CloseHandle(pi.hProcess);return (int)code;
}
