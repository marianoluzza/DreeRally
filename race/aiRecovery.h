#ifndef AI_RECOVERY_H
#define AI_RECOVERY_H

//Mejora propia de DreeRally (no esta en dr.exe): saca a un rival que lleva unos segundos sin avanzar
//de zona (trabado contra una pared, perdido fuera de la pista o dado vuelta).
void aiRecoveryInit(void);
void aiRecoveryUpdate(int participant);

#endif
