# Info-collectes Montréal

Días de recogida de basura doméstica, reciclaje, residuos de alimentos y voluminosos en Montréal, leídos del servicio público Info-collectes de la Ville de Montréal.

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **Info-collectes Montréal** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Configuración

Abra la pestaña **Configuración** e indique:

- el **Código postal** y el **Número cívico** de una dirección en Montréal (p. ej. `H2Y 1C6`, `275`);
- el **Intervalo de actualización**: frecuencia de lectura del calendario (mínimo 10 minutos, una hora por defecto).

El botón **Probar la dirección** comprueba que el servicio conoce la dirección. El acceso es solo por la nube (montreal.ca): sin cuenta ni clave de API. Solo funcionan las direcciones de Montréal.

## Uso

La integración crea un dispositivo, _Info-collectes Montréal_, con un sensor por recogida semanal (basura doméstica, reciclaje, residuos de alimentos, voluminosos y escombros). Cada sensor da el **número de días hasta la próxima recogida** (0 = hoy).

Límites: solo se calculan las recogidas con un día fijo de la semana. La recogida estacional de residuos verdes la describe la ciudad en texto libre (rangos de fechas) y no se expone. Un ritmo distinto del semanal no se detecta.

## Escenas y paneles

**Disparadores**

- _Recogida hoy_ y _Recogida mañana_: se emiten una vez por recogida, con filtro por tipo de recogida. Variables: `type`, `label`, `date`, `weekday`. Uso típico: avisar la víspera para sacar los contenedores.

**Acción**

- _Actualizar las recogidas_: lee el calendario ahora y devuelve `next_type`, `next_date`, `next_days` y `count`.

**Widget**

- _Próximas recogidas_: el día de la semana y los días restantes de cada recogida (naranja hoy, azul mañana), con botón de actualización.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra una incidencia en el [repositorio de GitHub](https://github.com/gboulvin/gladys-info-collectes-montreal/issues).
