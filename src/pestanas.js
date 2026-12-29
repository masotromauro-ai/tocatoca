// pestanas-1 (11-dic-2026, Mauro: «la aplicación para alumnos es la versión más simplificada… priorizando la velocidad y la funcionalidad»).
// Las pestañas que NO son del alumno de todos los días se bajan RECIÉN cuando alguien las abre (cada una es su propio pedazo de Vite).
// El alumno baja sólo lo suyo (inicio, Práctica guiada, Canciones, Mis tareas, Colores y Quintas); lo del profesor, el administrador y lo que
// está en desarrollo (Teoría, El Código, Entrenador, Bandoneón, Ejecución, Acordeón, las herramientas de armonía) llega a pedido.
// Se usan como siempre (<NivelesTab …/>); App.jsx las envuelve en <Diferida> (shared/ui/Diferida.jsx), que dice «Cargando…» o, sin red, «Reintentar».
// Una pestaña nueva que no sea del alumno entra acá, no como import directo en App.jsx (lo vigila pruebas/arquitectura.mjs).
import { lazy } from "react";

const diferida = (cargar, nombre) => lazy(() => cargar().then((m) => ({ default: m[nombre] })));

export const ElCodigoTab = diferida(() => import("./features/codigo/ElCodigoTab.jsx"), "ElCodigoTab");
export const TeoriaTab = diferida(() => import("./features/teoria/TeoriaTab.jsx"), "TeoriaTab");
export const OrganizadorTab = diferida(() => import("./features/clases/OrganizadorTab.jsx"), "OrganizadorTab");
export const ModosTab = diferida(() => import("./features/herramientas/modos/ModosTab.jsx"), "ModosTab");
export const AcordeTab = diferida(() => import("./features/herramientas/acorde/AcordeTab.jsx"), "AcordeTab");
export const ProgresionTab = diferida(() => import("./features/herramientas/progresion/ProgresionTab.jsx"), "ProgresionTab");
export const BibliotecaTab = diferida(() => import("./features/herramientas/biblioteca/BibliotecaTab.jsx"), "BibliotecaTab");
export const BandoneonTab = diferida(() => import("./features/bandoneon/BandoneonTab.jsx"), "BandoneonTab");
export const CalibrarTab = diferida(() => import("./features/bandoneon/CalibrarTab.jsx"), "CalibrarTab");
export const MensajesTab = diferida(() => import("./features/mensajes/MensajesTab.jsx"), "MensajesTab");
export const AfinadorTab = diferida(() => import("./features/bandoneon/AfinadorTab.jsx"), "AfinadorTab");
export const EjecucionTab = diferida(() => import("./features/bandoneon/EjecucionTab.jsx"), "EjecucionTab");
export const DosManosTabletTab = diferida(() => import("./features/bandoneon/DosManosTabletTab.jsx"), "DosManosTabletTab");
export const QueInstrumento = diferida(() => import("./features/integrantes/QuienToca.jsx"), "QueInstrumento");
export const CambiarToca = diferida(() => import("./features/integrantes/QuienToca.jsx"), "CambiarToca");
export const AcordeonTab = diferida(() => import("./features/acordeon/AcordeonTab.jsx"), "AcordeonTab");
export const EntrenadorTab = diferida(() => import("./features/entrenador/EntrenadorTab.jsx"), "EntrenadorTab");
export const AdministracionTab = diferida(() => import("./features/administracion/AdministracionTab.jsx"), "AdministracionTab");
export const AvanzadoTab = diferida(() => import("./features/administracion/AvanzadoTab.jsx"), "AvanzadoTab");
export const ManualTab = diferida(() => import("./features/administracion/ManualTab.jsx"), "ManualTab");
export const DesarrolloTab = diferida(() => import("./features/administracion/DesarrolloTab.jsx"), "DesarrolloTab");
export const MisAlumnosTab = diferida(() => import("./features/habilitaciones/MisAlumnosTab.jsx"), "MisAlumnosTab");
export const HabilitacionesTab = diferida(() => import("./features/habilitaciones/HabilitacionesTab.jsx"), "HabilitacionesTab");
export const NivelesTab = diferida(() => import("./features/habilitaciones/NivelesTab.jsx"), "NivelesTab");
export const EstadisticasTab = diferida(() => import("./features/estadisticas/EstadisticasTab.jsx"), "EstadisticasTab");
export const ContenidoTab = diferida(() => import("./features/contenido/ContenidoTab.jsx"), "ContenidoTab");

// interfaz-1 (22-dic-2026): dos piezas que se muestran ADENTRO de la página de cada persona (la conversación y el avance). App.jsx se las pasa: un feature no importa de otro.
export const Hilo = diferida(() => import("./features/mensajes/Hilo.jsx"), "Hilo");
export const AvanceAlumno = diferida(() => import("./features/estadisticas/AvanceAlumno.jsx"), "AvanceAlumno");
