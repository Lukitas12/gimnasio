# Gimnasio sin señal

App de Lukitas para el gimnasio: rutina, series, agua y creatina sin internet. Los datos no están acá: se sincronizan con su planilla privada.

## extras
- `Offline.gs`: código para el Apps Script de la planilla del reloj (archivo nuevo).
- `salud-syncOffline.js`: función que va en Salud (antes de `function gRelBtn(){`), y en `syncReloj` cambiar `render();return okLee}` por `render();syncOffline();return okLee}`.
