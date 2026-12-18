Mila.Módulo({
  define: "Simu.InterfazMódulos",
  necesita: ["$milascript/base"],
  usa: ["componentes", "disenio", "cables", "carga"],
});


Simu.InterfazMódulos._tiposDeMóduloAgregables = [
  { clase: "LED", etiqueta: "Led" },
  { clase: "BUZZER", etiqueta: "Buzzer" },
  { clase: "ULTRASONIC", etiqueta: "Sensor ultrasónico" },
  { clase: "LED_MATRIX", etiqueta: "Matriz de LEDs" },
  { clase: "LDR", etiqueta: "LDR" },
  { clase: "SERVO", etiqueta: "Servo" },
  { clase: "BOMBILLA", etiqueta: "Bombilla" },
  { clase: "OBSTÁCULO", etiqueta: "Obstáculo" },
];


Simu.InterfazMódulos._lienzoSvg = null;
Simu.InterfazMódulos._mapaNodos = [];
Simu.InterfazMódulos._claveSeleccionada = null;
Simu.InterfazMódulos._rectSeleccion = null;
Simu.InterfazMódulos._iconoMover = null;
Simu.InterfazMódulos._arrastreIcono = null;
Simu.InterfazMódulos._menuContextual = null;
Simu.InterfazMódulos._cerrarMenuAlClickear = null;
Simu.InterfazMódulos._panelColor = null;
Simu.InterfazMódulos._pickerColor = null;
Simu.InterfazMódulos._iconoRotar = null;
Simu.InterfazMódulos._iconoEliminar = null;
Simu.InterfazMódulos._arrastreRotación = null;
Simu.InterfazMódulos._svgCono = null;
Simu.InterfazMódulos._formaCono = null;
Simu.InterfazMódulos._puntoImpacto = null;
Simu.InterfazMódulos._panelBombilla = null;
Simu.InterfazMódulos._casillaBombilla = null;
Simu.InterfazMódulos._deslizadorBombilla = null;

Simu.InterfazMódulos.Inicializar = function () {
  if (Simu.InterfazMódulos._lienzoSvg) {
    Simu.InterfazMódulos._lienzoSvg.removeEventListener(
      "click",
      Simu.InterfazMódulos._onClickLienzo_,
    );
    Simu.InterfazMódulos._lienzoSvg.removeEventListener(
      "contextmenu",
      Simu.InterfazMódulos._onContextMenu_,
    );
  }
  Simu.InterfazMódulos._OcultarMenuContextual_();
  Simu.InterfazMódulos._claveSeleccionada = null;
  Simu.InterfazMódulos._QuitarOverlaySelección_();


  Simu.InterfazMódulos._lienzoSvg = Simu.Diseño.escenario._lienzo._nodoHtml;
  Simu.InterfazMódulos._ReconstruirMapaDeNodos_();


  Simu.InterfazMódulos._lienzoSvg.addEventListener(
    "click",
    Simu.InterfazMódulos._onClickLienzo_,
  );
  Simu.InterfazMódulos._lienzoSvg.addEventListener(
    "contextmenu",
    Simu.InterfazMódulos._onContextMenu_,
  );
};


Simu.InterfazMódulos._ReconstruirMapaDeNodos_ = function () {
  const claves = Object.keys(Simu.Diseño.componentes);
  const contenido = Simu.Diseño.escenario._lienzo._contenido;
  Simu.InterfazMódulos._mapaNodos = claves
    .map((clave, i) => ({
      clave,
      nodo: contenido[i] ? contenido[i]._nodoHtml : null,
    }))
    .filter((entrada) => entrada.nodo);
};


Simu.InterfazMódulos._componenteBajoElCursor_ = function (clientX, clientY) {
  for (let i = Simu.InterfazMódulos._mapaNodos.length - 1; i >= 0; i--) {
    const { clave, nodo } = Simu.InterfazMódulos._mapaNodos[i];
    const rect = nodo.getBoundingClientRect();
    if (
      clientX >= rect.left &&
      clientX <= rect.right &&
      clientY >= rect.top &&
      clientY <= rect.bottom
    ) {
      return clave;
    }
  }
  return null;
};


Simu.InterfazMódulos._onClickLienzo_ = function (evento) {
  if (Simu.Cables._estadoDibujo !== null) return;
  if (Simu.Cables._pinBajoElCursor_(evento.clientX, evento.clientY)) return;
  if (Simu.Cables._cableBajoElCursor_(evento.clientX, evento.clientY)) return;


  const clave = Simu.InterfazMódulos._componenteBajoElCursor_(
    evento.clientX,
    evento.clientY,
  );
  if (clave) {
    Simu.InterfazMódulos._Seleccionar_(clave);
  } else {
    Simu.InterfazMódulos.Deseleccionar();
  }
};


Simu.InterfazMódulos._Seleccionar_ = function (clave) {
  if (Simu.InterfazMódulos._claveSeleccionada === clave) {
    Simu.InterfazMódulos.Deseleccionar();
    return;
  }
  Simu.InterfazMódulos._claveSeleccionada = clave;
  Simu.InterfazMódulos.ActualizarOverlay_();
};


Simu.InterfazMódulos.Deseleccionar = function () {
  Simu.InterfazMódulos._claveSeleccionada = null;
  Simu.InterfazMódulos._QuitarOverlaySelección_();
};


Simu.InterfazMódulos.ActualizarOverlay_ = function () {
  if (!Simu.InterfazMódulos._claveSeleccionada) return;
  const entrada = Simu.InterfazMódulos._mapaNodos.find(
    (e) => e.clave === Simu.InterfazMódulos._claveSeleccionada,
  );
  if (!entrada) {
    Simu.InterfazMódulos.Deseleccionar();
    return;
  }


  const MARGEN = 6;
  const rect = entrada.nodo.getBoundingClientRect();


  if (!Simu.InterfazMódulos._rectSeleccion) {
    const rectSeleccion = document.createElement("div");
    rectSeleccion.style.cssText = [
      "position:fixed",
      "border:2px dashed #2d8cff",
      "border-radius:4px",
      "pointer-events:none",
      "z-index:900",
    ].join(";");
    document.body.appendChild(rectSeleccion);
    Simu.InterfazMódulos._rectSeleccion = rectSeleccion;
  }
  Simu.InterfazMódulos._rectSeleccion.style.left = `${rect.left - MARGEN}px`;
  Simu.InterfazMódulos._rectSeleccion.style.top = `${rect.top - MARGEN}px`;
  Simu.InterfazMódulos._rectSeleccion.style.width = `${rect.width + MARGEN * 2}px`;
  Simu.InterfazMódulos._rectSeleccion.style.height = `${rect.height + MARGEN * 2}px`;


  if (!Simu.InterfazMódulos._iconoMover) {
    const iconoMover = document.createElement("div");
    iconoMover.title = "Mover módulo";
    iconoMover.textContent = "⋮⋮";
    iconoMover.style.cssText = [
      "position:fixed",
      "width:22px",
      "height:22px",
      "line-height:22px",
      "text-align:center",
      "background:#2d8cff",
      "color:#fff",
      "border-radius:5px",
      "cursor:grab",
      "user-select:none",
      "z-index:901",
    ].join(";");
    document.body.appendChild(iconoMover);
    Simu.InterfazMódulos._iconoMover = iconoMover;
  }
  Simu.InterfazMódulos._iconoMover.style.left = `${rect.left - MARGEN - 11}px`;
  Simu.InterfazMódulos._iconoMover.style.top = `${rect.top - MARGEN - 11}px`;
  Simu.InterfazMódulos._iconoMover.onpointerdown =
    Simu.InterfazMódulos._onPointerDownIcono_;

  if (!Simu.InterfazMódulos._iconoRotar) {
    const iconoRotar = document.createElement("div");
    iconoRotar.title = "Rotar módulo (con Shift, de a 15°)";
    iconoRotar.textContent = "⟳";
    iconoRotar.style.cssText = [
      "position:fixed",
      "width:22px",
      "height:22px",
      "line-height:22px",
      "text-align:center",
      "background:#2d8cff",
      "color:#fff",
      "border-radius:5px",
      "cursor:grab",
      "user-select:none",
      "z-index:901",
    ].join(";");
    document.body.appendChild(iconoRotar);
    Simu.InterfazMódulos._iconoRotar = iconoRotar;
  }
  Simu.InterfazMódulos._iconoRotar.style.left = `${rect.right + MARGEN - 11}px`;
  Simu.InterfazMódulos._iconoRotar.style.top = `${rect.top - MARGEN - 11}px`;
  Simu.InterfazMódulos._iconoRotar.onpointerdown =
    Simu.InterfazMódulos._onPointerDownIconoRotar_;

const datos =
    Simu.Diseño.componentes[Simu.InterfazMódulos._claveSeleccionada];


  if (datos && datos.clase !== "BOARD") {
    if (!Simu.InterfazMódulos._iconoEliminar) {
      const iconoEliminar = document.createElement("div");
      iconoEliminar.title = "Eliminar módulo";
      iconoEliminar.textContent = "✕";
      iconoEliminar.style.cssText = [
        "position:fixed",
        "width:22px",
        "height:22px",
        "line-height:22px",
        "text-align:center",
        "background:#e74c3c",
        "color:#fff",
        "border-radius:5px",
        "cursor:pointer",
        "user-select:none",
        "z-index:901",
      ].join(";");
      iconoEliminar.addEventListener("click", (e) => {
        e.stopPropagation();
        Simu.InterfazMódulos._EliminarComponenteSeleccionado_();
      });
      document.body.appendChild(iconoEliminar);
      Simu.InterfazMódulos._iconoEliminar = iconoEliminar;
    }
    Simu.InterfazMódulos._iconoEliminar.style.left = `${rect.right + MARGEN - 11}px`;
    Simu.InterfazMódulos._iconoEliminar.style.top = `${rect.bottom + MARGEN - 11}px`;
  } else {
    Simu.InterfazMódulos._QuitarIconoEliminar_();
  }
  if (datos && datos.clase === "LED") {
    Simu.InterfazMódulos._MostrarPanelColor_(datos.componente, rect, MARGEN);
  } else {
    Simu.InterfazMódulos._OcultarPanelColor_();
  }
  if( datos && datos.clase === "BOMBILLA") {
    Simu.InterfazMódulos._MostrarPanelBombilla_(datos.componente, rect, MARGEN);
  } else {
    Simu.InterfazMódulos._OcultarPanelBombilla_();
  }
  if (datos && datos.clase === "ULTRASONIC") {
    Simu.InterfazMódulos._MostrarCono_(datos.componente);
  } else {
    Simu.InterfazMódulos._OcultarCono_();
  }
};


Simu.InterfazMódulos._QuitarOverlaySelección_ = function () {
  if (
    Simu.InterfazMódulos._rectSeleccion &&
    Simu.InterfazMódulos._rectSeleccion.parentNode
  ) {
    Simu.InterfazMódulos._rectSeleccion.parentNode.removeChild(
      Simu.InterfazMódulos._rectSeleccion,
    );
  }
  Simu.InterfazMódulos._rectSeleccion = null;
  if (
    Simu.InterfazMódulos._iconoMover &&
    Simu.InterfazMódulos._iconoMover.parentNode
  ) {
    Simu.InterfazMódulos._iconoMover.parentNode.removeChild(
      Simu.InterfazMódulos._iconoMover,
    );
  }
  Simu.InterfazMódulos._iconoMover = null;
  Simu.InterfazMódulos._OcultarPanelColor_();
  Simu.InterfazMódulos._OcultarPanelBombilla_();
  Simu.InterfazMódulos._OcultarCono_();
  if (Simu.InterfazMódulos._iconoRotar && Simu.InterfazMódulos._iconoRotar.parentNode) {
    Simu.InterfazMódulos._iconoRotar.parentNode.removeChild(Simu.InterfazMódulos._iconoRotar);
  }
  Simu.InterfazMódulos._iconoRotar = null;
   Simu.InterfazMódulos._QuitarIconoEliminar_();
};

Simu.InterfazMódulos._QuitarIconoEliminar_ = function () {
  if (
    Simu.InterfazMódulos._iconoEliminar &&
    Simu.InterfazMódulos._iconoEliminar.parentNode
  ) {
    Simu.InterfazMódulos._iconoEliminar.parentNode.removeChild(
      Simu.InterfazMódulos._iconoEliminar,
    );
  }
  Simu.InterfazMódulos._iconoEliminar = null;
};

Simu.InterfazMódulos._EliminarComponenteSeleccionado_ = function () {
  const clave = Simu.InterfazMódulos._claveSeleccionada;
  const datos = Simu.Diseño.componentes[clave];
  if (!datos) return;
  Simu.Cables._cables
    .filter((c) => c.pinA.componente === datos.componente || c.pinB.componente === datos.componente)
    .forEach((c) => Simu.Cables._eliminarCable_(c));
  const escenario = Simu.Diseño.escenario;
  const índice = Object.keys(Simu.Diseño.componentes).indexOf(clave);
  const dibujable = escenario._lienzo._contenido[índice];
  if (dibujable._nodoHtml && dibujable._nodoHtml.parentNode) {
    dibujable._nodoHtml.parentNode.removeChild(dibujable._nodoHtml);
  }
  escenario._lienzo._contenido.splice(índice, 1);
  escenario._contenido.splice(índice, 1);
  delete Simu.Diseño.componentes[clave];
  Simu.InterfazMódulos.Deseleccionar();
  Simu.Cables._construirMapaDePinesANodos_();
  Simu.InterfazMódulos._ReconstruirMapaDeNodos_();
};


Simu.InterfazMódulos._MostrarPanelColor_ = function (componente, rect, margen) {
  if (!Simu.InterfazMódulos._panelColor) {
    const panel = document.createElement("div");
    panel.style.cssText = [
      "position:fixed",
      "background:#2d2d2d",
      "border:1px solid #555",
      "border-radius:8px",
      "padding:6px 8px",
      "display:flex",
      "align-items:center",
      "box-shadow:0 4px 12px rgba(0,0,0,0.5)",
      "z-index:901",
    ].join(";");


    const picker = document.createElement("input");
    picker.type = "color";
    picker.title = "Color del led";
    picker.style.cssText =
      "width:28px;height:24px;border:none;background:none;cursor:pointer;padding:0";
    picker.addEventListener("click", (e) => e.stopPropagation());
    panel.appendChild(picker);


    document.body.appendChild(panel);
    Simu.InterfazMódulos._panelColor = panel;
    Simu.InterfazMódulos._pickerColor = picker;
  }


  Simu.InterfazMódulos._pickerColor.value = componente.color();
  Simu.InterfazMódulos._pickerColor.oninput = function () {
    componente.CambiarColorA_(Simu.InterfazMódulos._pickerColor.value);
  };

  Simu.InterfazMódulos._panelColor.style.left = `${rect.right + margen + 30}px`;
  Simu.InterfazMódulos._panelColor.style.top = `${rect.top - margen}px`;
};


Simu.InterfazMódulos._OcultarPanelColor_ = function () {
  if (
    Simu.InterfazMódulos._panelColor &&
    Simu.InterfazMódulos._panelColor.parentNode
  ) {
    Simu.InterfazMódulos._panelColor.parentNode.removeChild(
      Simu.InterfazMódulos._panelColor,
    );
  }
  Simu.InterfazMódulos._panelColor = null;
  Simu.InterfazMódulos._pickerColor = null;
};

Simu.InterfazMódulos._MostrarPanelBombilla_ = function (componente, rect, margen) {
  if (!Simu.InterfazMódulos._panelBombilla) {
    const panel = document.createElement("div");
    panel.style.cssText = [
      "position:fixed",
      "background:#2d2d2d",
      "border:1px solid #555",
      "border-radius:8px",
      "padding:6px 10px",
      "display:flex",
      "align-items:center",
      "gap:10px",
      "color:#eee",
      "font-size:14px",
      "box-shadow:0 4px 12px rgba(0,0,0,0.5)",
      "z-index:901",
    ].join(";");

    const etiqueta = document.createElement("label");
    etiqueta.style.cssText = "display:flex; align-items:center; gap:6px; cursor:pointer";
    const casilla = document.createElement("input");
    casilla.type = "checkbox";
    casilla.title = "Encender o apagar la bombilla";
    casilla.addEventListener("click", (e) => e.stopPropagation());
    etiqueta.appendChild(casilla);
    etiqueta.appendChild(document.createTextNode("Encender"));
    panel.appendChild(etiqueta);

    const deslizador = document.createElement("input");
    deslizador.type = "range";
    deslizador.min = "0";
    deslizador.max = "100";
    deslizador.value = "100";
    deslizador.title = "Intensidad luminica de la bombilla";
    deslizador.style.cssText =
      "width:90px;cursor:pointer";
    deslizador.addEventListener("click", (e) => e.stopPropagation());
    panel.appendChild(deslizador);

    document.body.appendChild(panel);
    Simu.InterfazMódulos._panelBombilla = panel;
    Simu.InterfazMódulos._casillaBombilla = casilla;
    Simu.InterfazMódulos._deslizadorBombilla = deslizador;
  }


  Simu.InterfazMódulos._casillaBombilla.checked = componente.estáEncendido();
  Simu.InterfazMódulos._casillaBombilla.onchange = function () {
    componente.CambiarEncendidoA_(Simu.InterfazMódulos._casillaBombilla.checked);
  };
  Simu.InterfazMódulos._deslizadorBombilla.oninput = function () {
    componente.CambiarIntensidadLuminicaA_(Simu.InterfazMódulos._deslizadorBombilla.value / 100);
  };

  Simu.InterfazMódulos._panelBombilla.style.left = `${rect.right + margen + 30}px`;
  Simu.InterfazMódulos._panelBombilla.style.top = `${rect.top - margen}px`;
};

Simu.InterfazMódulos._OcultarPanelBombilla_ = function () {
  if (
    Simu.InterfazMódulos._panelBombilla &&
    Simu.InterfazMódulos._panelBombilla.parentNode
  ) {
    Simu.InterfazMódulos._panelBombilla.parentNode.removeChild(
      Simu.InterfazMódulos._panelBombilla,
    );
  }
  Simu.InterfazMódulos._panelBombilla = null;
  Simu.InterfazMódulos._casillaBombilla = null;
  Simu.InterfazMódulos._deslizadorBombilla = null;
};

Simu.InterfazMódulos._PASO_ROTACIÓN = 15;

Simu.InterfazMódulos._onPointerDownIconoRotar_ = function (evento) {
  evento.preventDefault();
  evento.stopPropagation();
  const clave = Simu.InterfazMódulos._claveSeleccionada;
  const entrada = Simu.InterfazMódulos._mapaNodos.find((e) => e.clave === clave);
  if (!entrada) return;
  const rect = entrada.nodo.getBoundingClientRect();
  const centro = { x: (rect.left + rect.right) / 2, y: (rect.top + rect.bottom) / 2 };
  const componente = Simu.Diseño.componentes[clave].componente;
  Simu.InterfazMódulos._arrastreRotación = {
    componente,
    centro,
    ánguloInicialDelPuntero: Simu.InterfazMódulos._ánguloDesde_Hasta_(centro, evento),
    rotaciónInicial: componente.rotación(),
  };
  document.addEventListener("pointermove", Simu.InterfazMódulos._onPointerMoveIconoRotar_);
  document.addEventListener("pointerup", Simu.InterfazMódulos._onPointerUpIconoRotar_);
};

Simu.InterfazMódulos._ánguloDesde_Hasta_ = function (centro, evento) {
  return (Math.atan2(evento.clientY - centro.y, evento.clientX - centro.x) * 180) / Math.PI;
};

Simu.InterfazMódulos._onPointerMoveIconoRotar_ = function (evento) {
  const arrastre = Simu.InterfazMódulos._arrastreRotación;
  if (!arrastre) return;
  let rotación =
    arrastre.rotaciónInicial +
    Simu.InterfazMódulos._ánguloDesde_Hasta_(arrastre.centro, evento) -
    arrastre.ánguloInicialDelPuntero;
  if (evento.shiftKey) {
    const paso = Simu.InterfazMódulos._PASO_ROTACIÓN;
    rotación = Math.round(rotación / paso) * paso;
  }
  arrastre.componente.CambiarRotaciónA_(rotación);
  Simu.Cables.ActualizarPosicionesCables_();
  Simu.InterfazMódulos.ActualizarOverlay_();
};

Simu.InterfazMódulos._onPointerUpIconoRotar_ = function () {
  Simu.InterfazMódulos._arrastreRotación = null;
  document.removeEventListener("pointermove", Simu.InterfazMódulos._onPointerMoveIconoRotar_);
  document.removeEventListener("pointerup", Simu.InterfazMódulos._onPointerUpIconoRotar_);
};

Simu.InterfazMódulos._MostrarCono_ = function (componente) {
  const cono = componente.conoEnPantalla();
  if (!cono) return;
  const rectLienzo = Simu.InterfazMódulos._lienzoSvg.getBoundingClientRect();

  if (!Simu.InterfazMódulos._svgCono) {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.style.cssText = "position:fixed;pointer-events:none;overflow:hidden;z-index:899";
    const forma = document.createElementNS(ns, "path");
    forma.setAttribute("fill", "none");
    forma.setAttribute("stroke", "#2d8cff");
    forma.setAttribute("stroke-width", "2");
    forma.setAttribute("stroke-dasharray", "6 4");
    const impacto = document.createElementNS(ns, "circle");
    impacto.setAttribute("r", "5");
    impacto.setAttribute("fill", "#e74c3c");
    svg.appendChild(forma);
    svg.appendChild(impacto);
    document.body.appendChild(svg);
    Simu.InterfazMódulos._svgCono = svg;
    Simu.InterfazMódulos._formaCono = forma;
    Simu.InterfazMódulos._puntoImpacto = impacto;
  }

  const svg = Simu.InterfazMódulos._svgCono;
  svg.style.left = `${rectLienzo.left}px`;
  svg.style.top = `${rectLienzo.top}px`;
  svg.style.width = `${rectLienzo.width}px`;
  svg.style.height = `${rectLienzo.height}px`;

  Simu.InterfazMódulos._formaCono.setAttribute(
    "d",
    "M " + cono.esquinas.map((e) => `${e.x - rectLienzo.left} ${e.y - rectLienzo.top}`).join(" L ") + " Z",
  );
  const impacto = Simu.InterfazMódulos._puntoImpacto;
  const chocó = cono.distanciaEnPixeles !== null;
  impacto.style.display = chocó ? "" : "none";
  if (chocó) {
    impacto.setAttribute("cx", cono.puntoDetectado.x - rectLienzo.left);
    impacto.setAttribute("cy", cono.puntoDetectado.y - rectLienzo.top);
  }
};

Simu.InterfazMódulos._OcultarCono_ = function () {
  if (Simu.InterfazMódulos._svgCono && Simu.InterfazMódulos._svgCono.parentNode) {
    Simu.InterfazMódulos._svgCono.parentNode.removeChild(Simu.InterfazMódulos._svgCono);
  }
  Simu.InterfazMódulos._svgCono = null;
  Simu.InterfazMódulos._formaCono = null;
  Simu.InterfazMódulos._puntoImpacto = null;
};

Simu.InterfazMódulos._onPointerDownIcono_ = function (evento) {
  evento.preventDefault();
  evento.stopPropagation();
  const clave = Simu.InterfazMódulos._claveSeleccionada;
  if (!clave) return;
  Simu.InterfazMódulos._arrastreIcono = {
    componente: Simu.Diseño.componentes[clave].componente,
    clientXInicial: evento.clientX,
    clientYInicial: evento.clientY,
    zoom: Simu.Diseño.escenario.cámara().zoom(),
  };
  Simu.InterfazMódulos._arrastreIcono.xInicial =
    Simu.InterfazMódulos._arrastreIcono.componente.posiciónEnX();
  Simu.InterfazMódulos._arrastreIcono.yInicial =
    Simu.InterfazMódulos._arrastreIcono.componente.posiciónEnY();
  document.addEventListener(
    "pointermove",
    Simu.InterfazMódulos._onPointerMoveIcono_,
  );
  document.addEventListener(
    "pointerup",
    Simu.InterfazMódulos._onPointerUpIcono_,
  );
};


Simu.InterfazMódulos._onPointerMoveIcono_ = function (evento) {
  const arrastre = Simu.InterfazMódulos._arrastreIcono;
  if (!arrastre) return;
  const dx = ((evento.clientX - arrastre.clientXInicial) * 100) / arrastre.zoom;
  const dy = ((evento.clientY - arrastre.clientYInicial) * 100) / arrastre.zoom;
  arrastre.componente.CambiarPosiciónXA_(Math.round(arrastre.xInicial + dx));
  arrastre.componente.CambiarPosiciónYA_(Math.round(arrastre.yInicial + dy));
  Simu.Cables.ActualizarPosicionesCables_();
  Simu.InterfazMódulos.ActualizarOverlay_();
};


Simu.InterfazMódulos._onPointerUpIcono_ = function () {
  Simu.InterfazMódulos._arrastreIcono = null;
  document.removeEventListener(
    "pointermove",
    Simu.InterfazMódulos._onPointerMoveIcono_,
  );
  document.removeEventListener(
    "pointerup",
    Simu.InterfazMódulos._onPointerUpIcono_,
  );
};


Simu.InterfazMódulos._onContextMenu_ = function (evento) {
  evento.preventDefault();
  Simu.InterfazMódulos._MostrarMenuContextual_(evento.clientX, evento.clientY);
};


Simu.InterfazMódulos._MostrarMenuContextual_ = function (clientX, clientY) {
  Simu.InterfazMódulos._OcultarMenuContextual_();


  const menu = document.createElement("div");
  menu.style.cssText = [
    "position:fixed",
    `left:${clientX}px`,
    `top:${clientY}px`,
    "background:#2d2d2d",
    "border:1px solid #555",
    "border-radius:8px",
    "padding:6px 0",
    "min-width:170px",
    "box-shadow:0 4px 12px rgba(0,0,0,0.5)",
    "z-index:1000",
  ].join(";");


  for (const tipo of Simu.InterfazMódulos._tiposDeMóduloAgregables) {
    const opción = document.createElement("div");
    opción.textContent = tipo.etiqueta;
    opción.style.cssText =
      "padding:6px 14px;color:#eee;cursor:pointer;font:14px sans-serif";
    opción.addEventListener("mouseenter", () => {
      opción.style.background = "#444";
    });
    opción.addEventListener("mouseleave", () => {
      opción.style.background = "transparent";
    });
    opción.addEventListener("click", (e) => {
      e.stopPropagation();
      Simu.InterfazMódulos._OcultarMenuContextual_();
      Simu.InterfazMódulos._AgregarComponente_(tipo.clase);
    });
    menu.appendChild(opción);
  }


  document.body.appendChild(menu);
  Simu.InterfazMódulos._menuContextual = menu;


  Simu.InterfazMódulos._cerrarMenuAlClickear = function (e) {
    if (!menu.contains(e.target)) {
      Simu.InterfazMódulos._OcultarMenuContextual_();
    }
  };
  setTimeout(() => {
    document.addEventListener(
      "click",
      Simu.InterfazMódulos._cerrarMenuAlClickear,
    );
    document.addEventListener(
      "contextmenu",
      Simu.InterfazMódulos._cerrarMenuAlClickear,
    );
  }, 0);
};


Simu.InterfazMódulos._OcultarMenuContextual_ = function () {
  if (
    Simu.InterfazMódulos._menuContextual &&
    Simu.InterfazMódulos._menuContextual.parentNode
  ) {
    Simu.InterfazMódulos._menuContextual.parentNode.removeChild(
      Simu.InterfazMódulos._menuContextual,
    );
  }
  Simu.InterfazMódulos._menuContextual = null;
  if (Simu.InterfazMódulos._cerrarMenuAlClickear) {
    document.removeEventListener(
      "click",
      Simu.InterfazMódulos._cerrarMenuAlClickear,
    );
    document.removeEventListener(
      "contextmenu",
      Simu.InterfazMódulos._cerrarMenuAlClickear,
    );
    Simu.InterfazMódulos._cerrarMenuAlClickear = null;
  }
};


Simu.InterfazMódulos._NuevaClaveParaClase_ = function (clase) {
  let contador = 1;
  let clave;
  do {
    clave = `${clase}_${contador}`;
    contador++;
  } while (clave in Simu.Diseño.componentes);
  return clave;
};


Simu.InterfazMódulos._AgregarComponente_ = function (clase) {
  const clave = Simu.InterfazMódulos._NuevaClaveParaClase_(clase);
  const datos = { clase, ubicación: Mila.Geometria.puntoEn__(20, 20) };
  const componente = Simu.Componentes.nuevo(datos);
  datos.componente = componente;
  delete datos.ubicación;
  Simu.Diseño.componentes[clave] = datos;


  Simu.Carga.alTerminarDeCargar(function () {
    Simu.InterfazMódulos._PlasmarComponenteNuevo_(componente);
    Simu.Cables._construirMapaDePinesANodos_();
    Simu.InterfazMódulos._ReconstruirMapaDeNodos_();
    Simu.InterfazMódulos._Seleccionar_(clave);
  });
};


Simu.InterfazMódulos._PlasmarComponenteNuevo_ = function (componente) {
  const escenario = Simu.Diseño.escenario;
  const elementoEscenario = Mila.Pantalla._nuevoElementoEscenario(
    componente,
    escenario,
  );
  escenario._contenido.push(elementoEscenario);
  const dibujable = Mila.Pantalla._dibujableParaDibujo_(
    elementoEscenario.dibujo(),
  );
  escenario._lienzo._contenido.push(dibujable);
  dibujable.PlasmarEnHtml(escenario._lienzo._nodoHtml);
};


