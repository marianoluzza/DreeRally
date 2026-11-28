#include "windowIcon.h"

#ifdef _WIN32
//Antes que SDL_syswm.h: lo incluye con el empaquetado de SDL y rompe los C_ASSERT de winnt.h.
#define WIN32_LEAN_AND_MEAN
#include <windows.h>
#include <SDL.h>
#include <SDL_syswm.h>

//El icono del juego original se lee de sus archivos, porque no se puede distribuir. Sin el archivo
//se usa el del ejecutable (DreeRally.rc), pidiendo cada tamano: SDL carga solo el primero, de 16 px,
//y en la barra de tareas se veria borroso.
void setWindowIcon(void)
{
    static HICON big, small;
    SDL_SysWMinfo info;

    if (!big)
        big = small = (HICON)LoadImageA(NULL, "DR.ICO", IMAGE_ICON, 0, 0, LR_LOADFROMFILE);
    if (!big) {
        HMODULE self = GetModuleHandleA(NULL);
        big = (HICON)LoadImageA(self, "SDL_app", IMAGE_ICON, GetSystemMetrics(SM_CXICON), GetSystemMetrics(SM_CYICON), 0);
        small = (HICON)LoadImageA(self, "SDL_app", IMAGE_ICON, GetSystemMetrics(SM_CXSMICON), GetSystemMetrics(SM_CYSMICON), 0);
    }
    SDL_VERSION(&info.version);
    if (big && SDL_GetWMInfo(&info) > 0) {
        SendMessage(info.window, WM_SETICON, ICON_BIG, (LPARAM)big);
        SendMessage(info.window, WM_SETICON, ICON_SMALL, (LPARAM)small);
    }
}
#else
void setWindowIcon(void)
{
}
#endif
