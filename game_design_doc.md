# Chiris Rush V5.0 - Documento de Diseño Técnico y Evolución

## 1. Análisis de Funcionalidades Actuales vs. Objetivo (SNES Quality)

El objetivo es alcanzar una calidad y profundidad similar a juegos de SNES (Sonic/Mario).

| Característica | Estado Actual | Objetivo (SNES Quality) | Brecha (Gap) |
| :--- | :--- | :--- | :--- |
| **Motor Físico** | Funcional (Gravedad, Fricción, Colisiones AABB). | Física pulida, pendientes, inercia compleja. | Falta manejo de pendientes (slopes) y momentum conservado en curvas. |
| **Niveles** | Cortos, lineales, basados en grilla simple. | Extensos, con verticalidad, rutas secretas y exploración. | Los niveles necesitan ser 4x más grandes y menos lineales. |
| **Combate** | Básico (saltar encima). | Jefes, proyectiles, estados de invulnerabilidad. | Faltan Jefes (Bosses) y mecánicas de ataque activo (disparo). |
| **Progresión** | Inexistente (se reinicia al refrescar). | Persistencia de High Scores y desbloqueables. | Falta `localStorage` o base de datos. |
| **Variedad** | 3 niveles, 1 tipo de enemigo. | Múltiples biomas, enemigos únicos por zona. | Se requiere diseño de enemigos específicos por nivel. |

---

## 2. Propuesta de Expansión de Niveles

Para que los niveles se sientan "adecuados", deben dejar de ser un "sprint" de 10 segundos y convertirse en una aventura de 2-3 minutos.

### Estrategia Técnica:
- **Aumentar Dimensiones:** Pasar de mapas de ~80 columnas a ~300-400 columnas.
- **Verticalidad:** Usar más el eje Y. No solo ir a la derecha, sino subir y bajar estructuras complejas.
- **Checkpoints:** Implementar banderas de guardado intermedio para no reiniciar desde cero al morir en niveles largos.

---

## 3. Propuesta de Villanos (Jefes Finales)

Teniendo en cuenta que el personaje es una esfera, los jefes deben basarse en **física, rebotes y velocidad**.

### Nivel 1: Green Hill Zone -> Boss: "The Crusher" (El Aplastador)
*   **Concepto:** Un bloque gigante con pistones hidráulicos.
*   **Mecánica:** Salta alto y cae con fuerza intentando aplastar a la esfera. Al caer, genera ondas de choque (partículas) que deben saltarse.
*   **Debilidad:** Cuando cae, se queda atascado unos segundos. El jugador debe usar ese tiempo para rebotar en las paredes y golpearlo en una luz roja superior.

### Nivel 2: Speed Highway -> Boss: "Mecha-Marble" (La Esfera Mecánica)
*   **Concepto:** Una copia robótica del jugador, pero más rápida y con pinchos.
*   **Mecánica:** Una carrera/persecución en un escenario infinito (loop). El jefe deja minas y usa turbos.
*   **Debilidad:** El jugador debe usar paneles de aceleración (Boost Pads) para alcanzar velocidad supersónica y embestir al jefe por detrás cuando este se sobrecalienta.

### Nivel 3: Kaizo Jump -> Boss: "Gravity Lord" (Señor de la Gravedad)
*   **Concepto:** Un ente flotante que controla el escenario.
*   **Mecánica:** No ataca directamente, pero invierte la gravedad del nivel (el techo se vuelve suelo) o rota la cámara. Lanza orbes lentos que persiguen al jugador.
*   **Debilidad:** El jugador debe esquivar los orbes haciendo que golpeen al propio jefe manipulando la gravedad.

---

## 4. Sistema de Superpoderes (Power-ups Activos)

Se implementará un sistema de disparo con la tecla **`F`**.

### Nuevo Objeto: Elemental Orbs
*   **Fire Orb (Rojo):**
    *   **Efecto:** Permite disparar bolas de fuego rectas.
    *   **Uso:** Destruye enemigos a distancia y derrite bloques de hielo (nuevos obstáculos).
*   **Ice Orb (Azul):**
    *   **Efecto:** Dispara esquirlas de hielo con gravedad (arco parabólico).
    *   **Uso:** Congela enemigos convirtiéndolos en bloques sólidos que se pueden usar como plataformas para llegar a lugares altos.

---

## 5. Sistema de Almacenamiento (High Scores)

Implementación de `localStorage` para persistencia local.

### Estructura de Datos (JSON):
```json
{
  "highScores": [
    { "level": 1, "score": 1500, "time": 45.2, "skin": "Magma" },
    { "level": 2, "score": 0, "time": 0, "skin": "Sonic Blue" }
  ],
  "unlockedSkins": ["BLUE", "RED", "GOLD"],
  "settings": { "soundVolume": 0.5 }
}
```

---

## 6. Plan de Implementación (Roadmap)

### Fase 1: Core Systems Upgrade
- [ ] Implementar sistema de proyectiles (Clase `Projectile`).
- [ ] Implementar manejo de tecla `F` y cooldowns.
- [ ] Crear items `FireFlower` y `IceFlower`.

### Fase 2: Storage & UI
- [ ] Crear `StorageManager` class.
- [ ] Guardar score al finalizar nivel.
- [ ] Mostrar tabla de High Scores en el Menú Principal.

### Fase 3: Boss System
- [ ] Crear clase base `Boss` (con barra de vida).
- [ ] Implementar Boss Nivel 1 ("The Crusher").
- [ ] Integrar Boss al final del nivel 1.

### Fase 4: Level Expansion
- [ ] Rediseñar Nivel 1 (x3 longitud).
- [ ] Añadir Checkpoints.
