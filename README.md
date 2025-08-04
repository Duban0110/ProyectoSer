
# Trivia Dev Grupal

¡Bienvenido a **Trivia Dev Grupal**!  
Una aplicación web diseñada para animar concursos de preguntas y respuestas entre varios equipos, con **sincronización en tiempo real**, confeti interactivo y un estilo _glassmorphism_ moderno.

---

## ✨ Características principales

| Función | Detalle |
|---------|---------|
| **Modo presentador / modo viewer** | Inicia el juego en cualquier navegador (host). Las demás pestañas / dispositivos se conectan con `?viewer` y solo visualizan el marcador. |
| **Sincronización mediante Socket.IO** | Puntajes, preguntas, finalistas y toasts se actualizan instantáneamente en todos los clientes. |
| **Selector de grupos por botones** | Cambia de equipo con un clic; el botón queda resaltado. |
| **Corrección de puntajes** | Botón `−1` en cada tarjeta para restar un punto en caso de error. |
| **Clasificatoria + final** | Los primeros equipos en alcanzar la meta pasan a la final (banco de preguntas distinto). |
| **Animación de confeti** | Al proclamar un ganador, aparece confeti en todas las pantallas. |
| **Diseño responsive** | Logo y layout se ajustan a móvil, tablet y escritorio. |
| **Pantalla de espera para viewers** | Muestra un mensaje hasta que el presentador inicia el juego. |

---

## 🗂 Estructura de carpetas

```
trivia/
├─ server.js               ← servidor Express + Socket.IO
├─ preguntas.json          ← banco de preguntas fase 1
├─ preguntas_final.json    ← banco de preguntas fase final
│
└─ public/
   ├─ index.html
   ├─ styles.css
   ├─ script.js
   └─ assets/
       └─ logo.png
```

---

## 🚀 Requisitos

* **Node.js** ≥ 14  
* Navegador moderno (Chrome, Edge, Firefox, Safari, Chromium-based)  
* Todos los dispositivos en la **misma red** (Wi-Fi o LAN)

---

## ⚙️ Instalación rápida

```bash
# 1. clona o descarga el repositorio
git clone https://github.com/Duban0110/ProyectoSer.git
cd trivia-dev-grupal

# 2. instala dependencias
npm install          # instala express y socket.io

# 3. inicia el servidor
node server.js
```

> El servidor arranca en **http://localhost:3000**  
> Si quieres exponerlo a tu LAN, asegúrate de que `server.js` escuche en `'0.0.0.0'` y abre el puerto 3000 en el firewall (Windows Defender / ufw, etc.).

---

## 👩‍💻 Uso

1. **Presentador / Host**  
   * Abre `http://<IP-PC>:3000`  
   * Escribe cuántos grupos jugarán, nómbralos y pulsa **«Iniciar juego»**.

2. **Pantallas viewer**  
   * Cualquier dispositivo en la red abre `http://<IP-PC>:3000/?viewer`.  
   * Verá la pantalla de espera hasta que el host comience.

3. **Flujo del juego**  
   * El host elige el grupo activo (botones azules).  
   * Selecciona la respuesta correcta → suma 1 punto.  
   * Cuando un grupo llega a la meta, se clasifica.  
   * Los dos primeros finalistas pasan a la fase final (nuevo banco de preguntas).  
   * El primero en llegar de nuevo a la meta gana 🏆 y se lanza confeti.

4. **Corrección de errores**  
   * Si otorgaste puntos al grupo equivocado, haz clic en **«−1»** dentro de su tarjeta.

---

## 🖼 Capturas (placeholders)

| Presentador | Viewer (espera) | Viewer (en juego) |
|-------------|-----------------|-------------------|
| ![host](/public/assets/host.jpg) | ![wait](/public/assets/wait.jpg) | ![viewer](/public/assets/viewer.jpg) |

---

## 📝 Personalización

| Quieres… | Edita… |
|----------|--------|
| **Cambiar logo**               | `public/assets/logo.png`. |
| **Modificar preguntas**        | `preguntas.json` y `preguntas_final.json`. |
| **Cambiar meta de puntos**     | `PUNTOS_META` en `script.js`. |
| **Máximo de grupos**           | `MAX_GRUPOS` en `script.js`. |

---

## 🛠 Desarrollo

1. Usa `nodemon` para recarga automática:

```bash
npm i -D nodemon
nodemon server.js
```

2. El cliente es puro HTML/CSS/JS; recarga el navegador después de cada cambio.

---

## ➕ Ideas futuras

* Autenticación ligera para prevenir hosts múltiples.
* Modo “ronda relámpago”.
* Sonidos y exportación de resultados.

---

## 📄 Licencia

MIT License

Copyright (c) 2025 Cristian Diaz

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction (…)
```

## 👨‍💻 Autor
Ing. Cristian Díaz

---
<p align="center">
  <img width="300" src="https://i.imgur.com/YYf2LgH.png">
</p>
