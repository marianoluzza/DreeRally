#include "aiRecovery.h"
#include "../defs.h"
#include "../dr.h"
#include "../raceParticipant.h"
#include "../variables.h"
#include "../diagnostics.h"
#include <math.h>
#include <stdlib.h>

//Mejora propia de DreeRally. La IA del original (calculateIAMovements_40AFC0) dobla solo con dos
//sensores que leen el mapa LR1 y no sabe hacia donde queda la pista: de frente a una pared vuelve a
//acelerar contra ella, y fuera de la pista los dos sensores leen bajo y dobla siempre al mismo lado.
//Si un rival pasa STUCK_FRAMES sin avanzar de zona, aqui se le dan las teclas hasta que avance: busca un
//camino sin paredes (mapa MAS) hasta la zona siguiente (mapa VAI), gira hacia un punto de ese camino unos
//40 px adelante y acelera cuando apunta hacia el; si queda casi quieto, marcha atras girando. Mientras
//avanza, la IA es la del original.

extern void *trxVaiBpk_5034D0;
extern int circuitVaiBpk_width_4A6858;
extern int circuitVaiBpk_height_503508;
extern int circuitVaiZones_4A685C;
extern int dword_4A7A20;
extern void *trxImaBpk_50A16C;   //TRn-MAS: el nibble bajo < 4 es pared (calculateUserMovements)
extern int circuitWidth_464F40;
extern int circuitHeight_4A7CF8;

#define STUCK_FRAMES 350        //5 s de cuadros de 14 ms; una zona se cruza en medio segundo
#define RECOVERY_FRAMES 350     //cada intento dura 5 s; despues se busca el camino de nuevo
#define RECOVERY_TRIES 3        //tras 3 intentos (15 s) vuelve un rato a la IA del original
#define REVERSE_FRAMES 45
#define BLOCKED_FRAMES 45       //casi quieto tanto tiempo fuera de la marcha atras: hay algo adelante
#define TARGET_REFRESH 10
#define LOOKAHEAD_CELLS 10      //celdas de 4 px del camino hasta el punto al que apunta
#define DRIVE_KEYS (IN_RACE_ACELERATE | IN_RACE_BRAKE | IN_RACE_LEFT | IN_RACE_RIGHT | IN_RACE_TURBO)

typedef struct AiRecovery {
	int lastProgress;
	int framesWithoutProgress;
	int recovering;
	int recoveryFrames;
	int targetX;
	int targetY;
	int targetZone;
	int reverseFrames;
	int blockedFrames;
	int tries;
	int pathLength;          //celdas del camino; 0 si se apunta en linea recta
} AiRecovery;

static AiRecovery recovery[4];

//Grilla de celdas de 4 px, la misma del mapa VAI. cellRoom: 0 si el centro de la celda es pared; si no,
//1 + cuantos anillos de celdas alrededor estan libres de pared (hasta MAX_ROOM). El coche mide unos 20 px:
//el camino busca primero celdas con 3 anillos libres (12 px). Los buffers se reusan entre carreras.
#define MAX_ROOM 4
static unsigned char *cellRoom;
static int *cellParent;
static int *cellQueue;
static int cellCapacity;
static int gridWidth;
static int gridHeight;

static void buildGrid(void)
{
	const unsigned char *mask = (const unsigned char *)trxImaBpk_50A16C;
	int cells, x, y;
	gridWidth = circuitVaiBpk_width_4A6858;
	gridHeight = circuitVaiBpk_height_503508;
	cells = gridWidth * gridHeight;
	if (!mask || cells <= 0 || gridWidth * 4 > circuitWidth_464F40 || gridHeight * 4 > circuitHeight_4A7CF8) {
		gridWidth = gridHeight = 0;
		return;
	}
	if (cells > cellCapacity) {
		free(cellRoom);
		free(cellParent);
		free(cellQueue);
		cellRoom = (unsigned char *)malloc(cells);
		cellParent = (int *)malloc(cells * sizeof(int));
		cellQueue = (int *)malloc(cells * sizeof(int));
		cellCapacity = cells;
		if (!cellRoom || !cellParent || !cellQueue) {
			cellCapacity = 0;
			gridWidth = gridHeight = 0;
			return;
		}
	}
	for (y = 0; y < gridHeight; y++)
		for (x = 0; x < gridWidth; x++)
			cellRoom[y * gridWidth + x] = (mask[(y * 4 + 2) * circuitWidth_464F40 + x * 4 + 2] & 0xF) >= 4;
	for (y = 0; y < gridHeight; y++) {
		for (x = 0; x < gridWidth; x++) {
			int ring, dx, dy, room;
			if (!cellRoom[y * gridWidth + x])
				continue;
			for (ring = 1, room = 1; ring < MAX_ROOM; ring++) {
				int clear = 1;
				for (dy = -ring; dy <= ring && clear; dy++)
					for (dx = -ring; dx <= ring && clear; dx++)
						if (x + dx < 0 || y + dy < 0 || x + dx >= gridWidth || y + dy >= gridHeight
							|| !cellRoom[(y + dy) * gridWidth + x + dx])
							clear = 0;
				if (!clear)
					break;
				room = ring + 1;
			}
			cellRoom[y * gridWidth + x] = (unsigned char)(room | 0x80);
		}
	}
	//0x80 marcaba las celdas ya medidas para que no cuenten como pared al medir las siguientes.
	for (x = 0; x < gridWidth * gridHeight; x++)
		cellRoom[x] &= 0x7F;
}

//Camino mas corto (en celdas, 8 vecinas) desde el coche hasta una celda de la zona pedida, pasando solo
//por celdas con al menos minRoom de lugar. Devuelve el largo del camino y deja en x,y el punto
//LOOKAHEAD_CELLS adelante.
static int findPath(int participant, int zone, int minRoom, int *x, int *y)
{
	const unsigned char *vai = (const unsigned char *)trxVaiBpk_5034D0;
	int start, head = 0, tail = 0, goal = -1, cells = gridWidth * gridHeight, i, length, cell;
	int startX = (int)raceParticipantIngame[participant].absolutePositionX_4A7DB4 >> 2;
	int startY = (int)raceParticipantIngame[participant].absolutePositionY_4A7DB8 >> 2;
	if (startX < 0 || startY < 0 || startX >= gridWidth || startY >= gridHeight)
		return 0;
	for (i = 0; i < cells; i++)
		cellParent[i] = -1;
	start = startY * gridWidth + startX;
	cellParent[start] = start;
	cellQueue[tail++] = start;
	while (head < tail) {
		int current = cellQueue[head++];
		int cx = current % gridWidth, cy = current / gridWidth, dx, dy;
		if (vai[current] == zone) {
			goal = current;
			break;
		}
		for (dy = -1; dy <= 1; dy++) {
			for (dx = -1; dx <= 1; dx++) {
				int nx = cx + dx, ny = cy + dy, next;
				if ((!dx && !dy) || nx < 0 || ny < 0 || nx >= gridWidth || ny >= gridHeight)
					continue;
				next = ny * gridWidth + nx;
				if (cellParent[next] >= 0 || cellRoom[next] < minRoom)
					continue;
				cellParent[next] = current;
				cellQueue[tail++] = next;
			}
		}
	}
	if (goal < 0)
		return 0;
	length = 0;
	for (cell = goal; cell != start; cell = cellParent[cell])
		length++;
	cell = goal;
	for (i = length; i > LOOKAHEAD_CELLS; i--)
		cell = cellParent[cell];
	*x = cell % gridWidth * 4 + 2;
	*y = cell / gridWidth * 4 + 2;
	return length > 0 ? length : 1;
}

static int raceProgress(int participant)
{
	return circuitVaiZones_4A685C * (unsigned char)raceParticipantIngame[participant].currentLap_4A7E08
		+ raceParticipantIngame[participant].actualVaiZone_4A7D00;
}

static int nextZone(int participant)
{
	int zone = raceParticipantIngame[participant].actualVaiZone_4A7D00 + 1;
	if (zone > circuitVaiZones_4A685C)
		zone = 1;
	return zone;
}

//Celda (en pixeles del circuito) de la zona pedida mas cercana al coche, en linea recta. Solo si no hay
//camino. 0 si la zona no existe.
static int findNearest(int participant, int zone, int *x, int *y)
{
	const unsigned char *vai = (const unsigned char *)trxVaiBpk_5034D0;
	float carX = raceParticipantIngame[participant].absolutePositionX_4A7DB4;
	float carY = raceParticipantIngame[participant].absolutePositionY_4A7DB8;
	float best = -1.0f;
	int cellX, cellY;
	for (cellY = 0; cellY < circuitVaiBpk_height_503508; cellY++) {
		for (cellX = 0; cellX < circuitVaiBpk_width_4A6858; cellX++) {
			if (vai[cellY * circuitVaiBpk_width_4A6858 + cellX] == zone) {
				float dx = cellX * 4 + 2 - carX;
				float dy = cellY * 4 + 2 - carY;
				float distance = dx * dx + dy * dy;
				if (best < 0.0f || distance < best) {
					best = distance;
					*x = cellX * 4 + 2;
					*y = cellY * 4 + 2;
				}
			}
		}
	}
	return best >= 0.0f;
}

//Diferencia en grados (-180 a 180) entre el angulo del coche y el que lo hace apuntar al objetivo.
//El frente es carAngle + 180 y el avance en Y va escalado por 0.833333 (calculateUserMovements).
static float angleToTarget(int participant)
{
	float dx = recovery[participant].targetX - raceParticipantIngame[participant].absolutePositionX_4A7DB4;
	float dy = recovery[participant].targetY - raceParticipantIngame[participant].absolutePositionY_4A7DB8;
	float wanted = (float)(atan2(-dx, -dy / 0.833333) * 57.29577951308232);
	float diff = wanted - raceParticipantIngame[participant].carAngle_4A7DAC;
	while (diff > 180.0f)
		diff -= 360.0f;
	while (diff < -180.0f)
		diff += 360.0f;
	return diff;
}

//Punto al que apuntar: por un camino con lugar para el coche, si no hay por uno cada vez mas pegado a
//las paredes, y si tampoco, la celda mas cercana de la zona en linea recta.
static int findTarget(int participant, int zone)
{
	AiRecovery *state = &recovery[participant];
	int minRoom;
	if (gridWidth > 0) {
		for (minRoom = MAX_ROOM; minRoom >= 1; minRoom--) {
			state->pathLength = findPath(participant, zone, minRoom, &state->targetX, &state->targetY);
			if (state->pathLength)
				return 1;
		}
	}
	state->pathLength = 0;
	return findNearest(participant, zone, &state->targetX, &state->targetY);
}

static void stopRecovery(int participant, const char *reason)
{
	AiRecovery *state = &recovery[participant];
	diagnosticLog("ia: rescate fin piloto=%d motivo=%s cuadros=%d zona=%d",
		participant, reason, state->recoveryFrames, raceParticipantIngame[participant].actualVaiZone_4A7D00);
	state->recovering = 0;
	state->framesWithoutProgress = 0;
}

void aiRecoveryInit(void)
{
	int participant;
	const char *backwards = getenv("DREERALLY_FORCE_AI_BACKWARDS");
	buildGrid();
	for (participant = 0; participant < 4; participant++) {
		recovery[participant].lastProgress = -1;
		recovery[participant].framesWithoutProgress = 0;
		recovery[participant].recovering = 0;
		recovery[participant].recoveryFrames = 0;
	}
	//Prueba: DREERALLY_FORCE_AI_BACKWARDS=1 larga dado vuelta al primer rival.
	if (backwards && *backwards == '1') {
		for (participant = 0; participant < numberOfParticipants_508D24; participant++) {
			if (participant != userRaceOrder_4A9EA8) {
				float angle = raceParticipantIngame[participant].carAngle_4A7DAC + 180.0f;
				if (angle >= 360.0f)
					angle -= 360.0f;
				raceParticipantIngame[participant].carAngle_4A7DAC = angle;
				diagnosticLog("ia: prueba piloto=%d largado dado vuelta", participant);
				break;
			}
		}
	}
}

void aiRecoveryUpdate(int participant)
{
	AiRecovery *state;
	unsigned char *keys;
	unsigned char drive = 0;
	float diff;
	int progress;

	if (participant < 0 || participant >= 4 || !trxVaiBpk_5034D0 || circuitVaiZones_4A685C <= 0)
		return;
	state = &recovery[participant];
	if (raceParticipantIngame[participant].hasFinishedTheRace_4A7E0C || raceParticipant2[participant].damageBar_4A6898 <= 0) {
		if (state->recovering)
			stopRecovery(participant, "fuera");
		state->framesWithoutProgress = 0;
		return;
	}

	progress = raceProgress(participant);
	if (progress != state->lastProgress) {
		state->lastProgress = progress;
		state->framesWithoutProgress = 0;
		if (state->recovering)
			stopRecovery(participant, "avanzo");
		return;
	}

	if (!state->recovering) {
		if (++state->framesWithoutProgress < STUCK_FRAMES)
			return;
		state->recovering = 1;
		state->tries = 1;
		state->recoveryFrames = 0;
		state->targetZone = -1;
		state->reverseFrames = raceParticipantIngame[participant].carVelocity_4A7DB0 < 1.0 ? REVERSE_FRAMES : 0;
		state->blockedFrames = 0;
		diagnosticLog("ia: rescate inicio piloto=%d vuelta=%d zona=%d pos=%d,%d angulo=%d velocidad=%.2f",
			participant, (unsigned char)raceParticipantIngame[participant].currentLap_4A7E08,
			raceParticipantIngame[participant].actualVaiZone_4A7D00,
			(int)raceParticipantIngame[participant].absolutePositionX_4A7DB4,
			(int)raceParticipantIngame[participant].absolutePositionY_4A7DB8,
			(int)raceParticipantIngame[participant].carAngle_4A7DAC,
			raceParticipantIngame[participant].carVelocity_4A7DB0);
	}

	//Si se le devuelve el control a la IA del original enseguida, fuera de la pista da vueltas en circulo:
	//se reintenta desde la marcha atras, y solo despues de varios intentos se la deja probar a ella.
	if (++state->recoveryFrames > RECOVERY_FRAMES) {
		if (state->tries >= RECOVERY_TRIES) {
			stopRecovery(participant, "tiempo");
			return;
		}
		state->tries++;
		state->recoveryFrames = 1;
		state->targetZone = -1;
		state->reverseFrames = REVERSE_FRAMES;
		state->blockedFrames = 0;
		diagnosticLog("ia: rescate reintento piloto=%d intento=%d", participant, state->tries);
	}
	if (state->targetZone != nextZone(participant) || state->recoveryFrames % TARGET_REFRESH == 1) {
		state->targetZone = nextZone(participant);
		if (!findTarget(participant, state->targetZone)) {
			stopRecovery(participant, "sinzona");
			return;
		}
	}

	diff = angleToTarget(participant);
	if (diff > 6.0f)
		drive |= IN_RACE_LEFT;
	else if (diff < -6.0f)
		drive |= IN_RACE_RIGHT;
	//Contra una pared no avanza ni puede girar en el lugar (el choque le devuelve el angulo): cada vez
	//que queda casi quieto un rato, otra vez marcha atras girando.
	if (state->reverseFrames == 0) {
		if (raceParticipantIngame[participant].carVelocity_4A7DB0 < 0.4)
			state->blockedFrames++;
		else
			state->blockedFrames = 0;
		if (state->blockedFrames >= BLOCKED_FRAMES) {
			state->blockedFrames = 0;
			state->reverseFrames = REVERSE_FRAMES;
		}
	}
	if (state->reverseFrames > 0) {
		state->reverseFrames--;
		drive |= IN_RACE_BRAKE;
	}
	else if (diff > -45.0f && diff < 45.0f)
		drive |= IN_RACE_ACELERATE;
	else if (raceParticipantIngame[participant].carVelocity_4A7DB0 > 1.5)
		drive |= IN_RACE_BRAKE;

	keys = (unsigned char *)&raceParticipantIngame[participant].dword_4A7D20[dword_4A7A20];
	*keys = (unsigned char)((*keys & ~DRIVE_KEYS) | drive);
	if (state->recoveryFrames % 35 == 1)
		diagnosticLog("ia: rescate paso piloto=%d cuadro=%d pos=%d,%d angulo=%d objetivo=%d,%d camino=%d dif=%d velocidad=%.2f teclas=0x%02x choque=%d,%d,%d",
			participant, state->recoveryFrames,
			(int)raceParticipantIngame[participant].absolutePositionX_4A7DB4,
			(int)raceParticipantIngame[participant].absolutePositionY_4A7DB8,
			(int)raceParticipantIngame[participant].carAngle_4A7DAC, state->targetX, state->targetY, state->pathLength, (int)diff,
			raceParticipantIngame[participant].carVelocity_4A7DB0, drive,
			raceParticipantIngame[participant].dword_4A7D14, raceParticipantIngame[participant].dword_4A7D18,
			raceParticipantIngame[participant].dword_4A7D1C);
}
