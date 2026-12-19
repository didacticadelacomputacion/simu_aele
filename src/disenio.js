Mila.Módulo({
  define:"Simu.Diseño",
  necesita:["$milascript/base"],
  usa:["$milascript/pantalla/todo","$milascript/geometria","componentes","cables","interfazModulos"]
});

Simu.Diseño.Inicializar = function(modo, placa, setupPlaca) {
  Mila.Contrato({
    Propósito: "Inicializar el módulo de diseño de simu-aele.",
    Parámetros: [
      [modo, Mila.Tipo.Texto], // Alguno de los modos válidos (PINES, MODULOS, ...)
      [placa, Mila.Tipo.Texto], // Alguna de las placas válidos (UNO, MEGA, NANO, ...)
      [setupPlaca] // Información de pines y módulos que llegan como argumento url.
        // Si es Mila.Nada, se usa la configuración por defecto (Simu.Diseño.pinesIO y Simu.Diseño.componentes).
    ]
  });
  Simu.Diseño.modo = modo;
  Simu.Diseño.placaActual = Simu.Diseño.placas[placa];
  if (setupPlaca.esAlgo()) {
    Simu.Diseño.pinesIO = setupPlaca.pinesIO;
    Simu.Diseño.componentes = setupPlaca.componentes;
  }
  Simu.Diseño.panel = Mila.Pantalla.nuevoPanel({colorFondo: Simu.ajustes.colorFondoTrabajo});

  Simu.Diseño.monitorAbierto = false;
  Simu.Diseño.EnviarPorConexiónSerial = console.log;
  let ejecutandoBajoAelE = (window.parent != window);
  if (ejecutandoBajoAelE) {
    // TODO: Por ahora hacemos que escriba directamente en el panel del monitor serial.
      // En la versión final, esto debería escribir en un canal de comunicación entre Simu y AelE
        // (podría ser una queue en localStorage, aunque hay que ver si es thread-safe)
    let printSerial = window.parent.eval("AELE.UI.IDE.printSerial");
    let abrir_monitor_serial = window.parent.eval("AELE.UI.IDE.abrir_monitor_serial");
    Simu.Diseño.EnviarPorConexiónSerial = function(mensaje) {
      if (!Simu.Diseño.monitorAbierto) {
        Simu.Diseño.monitorAbierto = true;
        abrir_monitor_serial(false);
      }
      printSerial(`${mensaje}\n`);
    };
  }
  return Simu.Diseño.panel;
};

Simu.Diseño.IniciarEjecución = function() {
  Mila.Contrato({
    Propósito: "Actualizar el escenario para mostrar el inicio de la ejecución del código."
  });
  const placa = Simu.Diseño.placaEnEscenario();
  if (placa.esAlgo() && placa.tieneLed_('On')) {
    placa.EstablecerLed_En_('On',true);
  }
};

Simu.Diseño.Actualizar = function() {
  Mila.Contrato({
    Propósito: "Actualizar el módulo de diseño de simu-aele."
  });
  if (Simu.Diseño.modo == "PINES") {
    Simu.Diseño.DibujarPines();
  } else {
    Simu.Diseño.DibujarMódulos();
  }
  Mila.Pantalla._Redimensionar();
};

Simu.Diseño.Reiniciar = function() {
  Mila.Contrato({
    Propósito: "Reiniciar el módulo de diseño de simu-aele."
  });
  Simu.Diseño.componentesRegistradosEnEjecuciónActual = {};
  if (Simu.Diseño.modo == "PINES") {
    Simu.Diseño.ReiniciarValoresPines();
  } else {
    Simu.Diseño.ReiniciarValoresMódulos();
  }
  Simu.Diseño.monitorAbierto = false;
  Mila.Pantalla._Redimensionar();
};

Simu.Diseño.pinesIO = {
  // TODO: En lugar de estar harcodeado, que se genere a partir del input del usuario.
  8:{modo:"ENTRADA", rango:"BINARIO"},
  9:{modo:"SALIDA", rango:"A256", valor:"-"},
  10:{modo:"SALIDA", rango:"BINARIO", valor:"-"},
  11:{modo:"ENTRADA", rango:"BINARIO"},
  12:{modo:"SALIDA", rango:"BINARIO", valor:"-"},
  A1:{modo:"SALIDA", rango:"BINARIO", valor:"-"},
  A3:{modo:"ENTRADA", rango:"BINARIO"},
  A4:{modo:"ENTRADA", rango:"A1024"}
};

Simu.Diseño.componentes = {
  // TODO: En lugar de estar harcodeado, que se genere a partir del input del usuario.
  UnoR3:{
    clase:"BOARD", modelo:"UNO_R3",
    ubicación:Mila.Geometria.puntoEn__(0,200)
  }/*,
  LED_8:{
    clase:"LED", color:"#ff0000",
    ubicación:Mila.Geometria.puntoEn__(0,0)
  },
  LDR_5:{
    clase:"LDR",
    ubicación:Mila.Geometria.puntoEn__(300,0)
  },
  ULTRASONIC_3_6:{
    clase:"ULTRASONIC",
    ubicación:Mila.Geometria.puntoEn__(800,400)
  },
  'LED_MATRIX_mi matriz led':{
    clase:"LED_MATRIX",
    ubicación:Mila.Geometria.puntoEn__(0,400)
  },
  'BOMBILLA_1':{
    clase:"BOMBILLA", 
    ubicación:Mila.Geometria.puntoEn__(500,0)
  },
  'OBSTÁCULO_1':{
    clase:"OBSTÁCULO",
    ubicación:Mila.Geometria.puntoEn__(500,400)
  },
  BUZZER_9:{
    clase:"BUZZER",
    ubicación:Mila.Geometria.puntoEn__(600,0)
  },
  SERVO_10:{
    clase:"SERVO", tipoPata:'pata4',
    ubicación:Mila.Geometria.puntoEn__(600,600)
  }*/
};

Simu.Diseño.componentesRegistradosEnEjecuciónActual = {};

Simu.Diseño.RegistrarComponente = function(componente) {
  Mila.Contrato({
    Propósito: "Registrar el componente dado en la ejecución actual.",
    Parámetros: [
      [componente, Mila.Tipo.RegistroCon_({
        "componente":Mila.Tipo.Texto,
        "nombre":Mila.Tipo.Texto
        // Podría tener más campos, como por ejemplo, el mapa de pines.
      })]
    ]
  });
  const clase = componente.componente;
  if (!(Simu.Diseño.componentesRegistradosEnEjecuciónActual.defineLaClave_(clase))) {
    Simu.Diseño.componentesRegistradosEnEjecuciónActual[clase] = {};
  }
  const nombre = componente.nombre;
  Simu.Diseño.componentesRegistradosEnEjecuciónActual[clase][nombre] = componente;
};

Simu.Diseño.componente_RegistradoConNombre_ = function(clase, nombre) {
  Mila.Contrato({
    Propósito: [
      "Describir el componente de la clase dada registrado con el nombre dado (o Nada si no hay ningún componente de la clase dada registrado con el nombre dado)",
      Mila.Tipo.O([Mila.Tipo.Componente, Mila.Tipo.Nada])
    ],
    Parámetros: [
      [clase,Mila.Tipo.Texto],
      [nombre,Mila.Tipo.Texto]
    ]
  });
  return Simu.Diseño.componentesRegistradosEnEjecuciónActual.defineLaClave_(clase)
    ? (
      Simu.Diseño.componentesRegistradosEnEjecuciónActual[clase].defineLaClave_(nombre)
      ? Simu.Diseño.componentesRegistradosEnEjecuciónActual[clase][nombre]
      : Mila.Nada
    )
    : Mila.Nada
  ;
};

Simu.Diseño.MoverCámara__ = function(x, y) {
  Mila.Contrato({
    Propósito: "Mover la cámara del escenario tanto como indiquen los desplazamientos dados en cada eje",
    Parámetros: [
      [x, Mila.Tipo.Entero],
      [y, Mila.Tipo.Entero]
    ],
    Precondiciones: [
      "El modo de visualización es Módulos",
      Simu.ajustes.modoVer == "MODULOS"
    ]
  });
  Simu.Diseño.escenario.MoverCámara__(x, y);
};

Simu.Diseño.DibujarPines = function() {
  Mila.Contrato({
    Propósito: "Dibujar el estado de los pines en el panel de diseño.",
    Precondiciones: [
      "El modo actual del simulador es Pines",
      Simu.Diseño.modo == "PINES"
    ]
  });
  const pines = [];
  for (let pin in Simu.mostrarPinesDesconectados.marcada()
    ? Simu.Diseño.placaActual.pines
    : Simu.Diseño.pinesIO
  ) {
    pines.push(Simu.Diseño.panelParaPin_(pin));
  }
  Simu.Diseño.panel.CambiarElementosA_(pines);
};

Simu.Diseño.InicializarMódulos = function() {
  Mila.Contrato({
    Propósito: "Inicializar el estado de los componentes.",
    Precondiciones: [
      "El modo actual del simulador es MODULOS",
      Simu.Diseño.modo == "MODULOS"
    ]
  });
  Simu.Diseño.componentes.valoresContenidos().conCadaUno(componente => {
    componente.componente = Simu.Componentes.nuevo(componente);
    delete componente.ubicación; // La ubicación pasa a estar dentro del componente
  });
};

Simu.Diseño.DibujarMódulos = function() {
  Mila.Contrato({
    Propósito: "Dibujar el estado de los componentes en el panel de diseño.",
    Precondiciones: [
      "El modo actual del simulador es MODULOS",
      Simu.Diseño.modo == "MODULOS"
    ]
  });
  const contenido = Simu.Diseño.componentes.valoresContenidos().transformados(componente => componente.componente);
  const escena = Mila.Escena.nueva({contenido});
  const cámara = Mila.Cámara.nueva({zoom:50});
  Simu.Diseño.escenario = Mila.Pantalla.nuevoEscenario({cámara, escena, modoHtml:Mila.Pantalla.ModoHtmlLienzo.Svg, colorFondo:Simu.ajustes.colorFondoTrabajo});
  Simu.Diseño.AgregarListenersEscenario();
  Simu.Diseño.panel.CambiarElementosA_(Simu.Diseño.escenario);
  Simu.Cables.Inicializar();
  Simu.InterfazMódulos.Inicializar();
  Simu.Diseño.IniciarMonitoreoDeLuz_();
};

Simu.Diseño.IniciarMonitoreoDeLuz_ = function() {
  Mila.Contrato({
    Propósito: "Actualizar periódicamente la lectura de luz de todos los ldr del escenario, sin depender de que el código los consulte."
  });
  if (Simu.Diseño._monitoreoDeLuzIniciado) {
    return;
  }
  Simu.Diseño._monitoreoDeLuzIniciado = true;
  setInterval(function() {
    for (let claveModulo in Simu.Diseño.componentes) {
      const módulo = Simu.Diseño.componentes[claveModulo];
    }
  }, 300);
};

Simu.Diseño.AgregarListenersEscenario = function() {
  Mila.Contrato({
    Propósito: "Registrar eventos para mover y zoomear el escenario."
  });
  const escenario = Simu.Diseño.escenario;
  const cámara = escenario.cámara();
  Simu.Diseño.arrastre = Mila.Nada;

  Mila.Evento.RegistrarArrastre(
    'ArrastreFondo',
    escenario._lienzo,
    function(dataArrastre) {
      escenario.CambiarPosiciónCámaraA_(Mila.Geometria.puntoEn__(
        Simu.Diseño.arrastre.posiciónInicial.x - (dataArrastre.desplazamientoEnX)*100/escenario.cámara().zoom(),
        Simu.Diseño.arrastre.posiciónInicial.y - (dataArrastre.desplazamientoEnY)*100/escenario.cámara().zoom()
      ));
      Simu.Cables.ActualizarPosicionesCables_();
      Simu.InterfazMódulos.ActualizarOverlay_();
    }, {
      fInicial: function(dataArrastre) {
        Simu.Diseño.arrastre = {posiciónInicial: cámara.posición()};
      },
      fFinal: function(dataArrastre) {
        Simu.Diseño.arrastre = Mila.Nada;
      }
    }
  );

  Mila.Evento.Registrar('Zoom',
    Mila.Evento.deRuedaMouse(Mila.Nada),
    function(evento) {
      const factor = evento.atributo_('desplazamiento') > 0 ? 1.1 : 0.9;
      escenario.ZoomearCámaraEn_(factor);
      Simu.Cables.ActualizarPosicionesCables_();
      Simu.InterfazMódulos.ActualizarOverlay_();
    }
  );
};

Simu.Diseño.AgregarListenersDeslizadores = function() {
  // TODO: esto lo pongo acá por ahora. Más adelante, que sea parte del código de inicialización de elementos de Pantalla
    // (en la función Simu.Diseño.panelParaModulo_). Hay que modificar el deslizador para que tome una función que se ejecute al
    // soltar.
  for (let claveModulo in Simu.Diseño.componentes) {
    if ('deslizador' in Simu.Diseño.componentes[claveModulo]) {
      Simu.Diseño.componentes[claveModulo].deslizador._nodoHtml.addEventListener('input', function() {
        let valor = Simu.Diseño.componentes[claveModulo].deslizador.valor();
        let unidad = {
          'LDR':'%',
          'ULTRASONIC':' cm'
        }[Simu.Diseño.componentes[claveModulo].clase];
        if ('etiqueta' in Simu.Diseño.componentes[claveModulo]) {
          Simu.Diseño.componentes[claveModulo].etiqueta.CambiarTextoA_(`${valor}${unidad}`);
        }
      });
    }
  }
};

Simu.Diseño.panelParaPin_ = function(pin) {
  Mila.Contrato({
    Propósito: [
      "Describe un nuevo panel para mostrar en el panel de diseño que refleje el estado del pin dado.",
      Mila.Tipo.Panel
    ],
    Parámetros: [
      [pin, Mila.Tipo.Texto]
    ]
  });
  const estáConectado = pin in Simu.Diseño.pinesIO;
  const botonConexion = Mila.Pantalla.nuevoBoton({texto:estáConectado ? "Desconectar" : "Conectar"});
  const panelIzquierdo = Mila.Pantalla.nuevoPanel({alto:"Minimizar",disposicion:"Horizontal"});
  const panelMedio = Mila.Pantalla.nuevoPanel({alto:"Minimizar",disposicion:"Horizontal"});
  const panelDerecho = Mila.Pantalla.nuevoPanel({alto:"Minimizar",disposicion:"Horizontal"});
  panelIzquierdo.AgregarElemento_(Mila.Pantalla.nuevaEtiqueta({texto:pin,ancho:60}));
  if (estáConectado) {
    const esEntrada = Simu.Diseño.pinesIO[pin].modo == "ENTRADA";
    const esDigital = Simu.Diseño.pinesIO[pin].rango == "BINARIO";
    panelIzquierdo.AgregarElemento_(Mila.Pantalla.nuevaEtiqueta({texto:"Modo:"}));
    panelIzquierdo.AgregarElemento_(Mila.Pantalla.nuevoBoton({texto:esEntrada ? "Entrada" : "Salida"}));
    panelIzquierdo.AgregarElemento_(Mila.Pantalla.nuevoBoton({texto:esDigital
      ? "Digital"
      : (Simu.Diseño.pinesIO[pin].rango == "A256" ? "Pwm" : "Analógica")
    }));
    if (esEntrada) {
      if (esDigital) {
        panelMedio.AgregarElemento_(Mila.Pantalla.nuevaCasillaVerificacion({ancho:"Maximizar"}));
      } else {
        panelMedio.AgregarElemento_(Mila.Pantalla.nuevoDeslizador({ancho:"Maximizar"}));
      }
    } else {
      const etiquetaValor = Mila.Pantalla.nuevaEtiqueta({texto:Simu.Diseño.pinesIO[pin].valor,ancho:"Maximizar"});
      Simu.Diseño.pinesIO[pin].etiqueta = etiquetaValor;
      panelMedio.AgregarElemento_(etiquetaValor);
    }
    panelDerecho.AgregarElemento_(botonConexion);
  } else {
    panelIzquierdo.AgregarElemento_(Mila.Pantalla.nuevaEtiqueta({texto:"(desconectado)"}));
    panelMedio.AgregarElemento_(botonConexion);
  }
  return Mila.Pantalla.nuevoPanel({elementos:[panelIzquierdo,panelMedio,panelDerecho],alto:"Minimizar",disposicion:"Horizontal"});
};

Simu.Diseño.Escribir = function(pin, valor) {
  Mila.Contrato({
    Propósito:"Actualizar el panel de diseño para reflejar que se escribió el valor dado en el pin dado.",
    Parámetros: [
      [pin, Mila.Tipo.Texto],
      [valor, Mila.Tipo.O([Mila.Tipo.Numero, Mila.Tipo.Texto])]
    ]
  });
  if (valor.esUnNumero()) {
    if (valor < 0) {
      Simu.Diseño.BOOM("No se puede escribir un valor negativo en un pin pwm.");
      return;
    } else if (valor > 255) {
      Simu.Diseño.BOOM("No se puede escribir un valor mayor a 255 en un pin pwm.");
      return;
    }
  }
  if (Simu.Diseño.modo == "PINES") {
    Simu.Diseño.AsignarValorPin(pin, valor);
    Mila.Pantalla._Redimensionar();
  } else if (Simu.Diseño.modo == "MODULOS") {
    let claveModulo = `PIN_${pin}`;
    if (claveModulo in Simu.Diseño.componentes && 'componente' in Simu.Diseño.componentes[claveModulo]) {
      // TODO
      // Simu.Diseño.componentes[claveModulo].componente.AsignarValor_(valor);
    }
  }
};

Simu.Diseño.lecturaDigital = function(pin) {
  // TODO
};

Simu.Diseño.lecturaAnalogica = function(pin) {
  // TODO
};

Simu.Diseño.distanciaLite = function(echo, trigger) {
  Mila.Contrato({
    Propósito:[
      "Describir la distancia medida por el sonar del panel de diseño conectado a los pines dados.",
      Mila.Tipo.Numero
    ],
    Parámetros: [
      [echo, Mila.Tipo.Texto],
      [trigger, Mila.Tipo.Texto]
    ]
  });
  if (Simu.Diseño.modo == "MODULOS") {
    const sonar = Simu.Diseño.componenteConectado_EnPines_('esUnSonar', {
      [echo]: 'pin_Echo',
      [trigger]: 'pin_Trigger'
    });
    if (sonar.esAlgo()) {
      return sonar.distanciaEnCm();
    }
    Simu.Diseño.BOOM(`No hay un sonar conectado a los pines ${echo} y ${trigger}.`);
  }
  return 0;
};

Simu.Diseño.distanciaConfig = function(nombre) {
  Mila.Contrato({
    Propósito:[
      "Describir la distancia medida por el sonar de nombre dado.",
      Mila.Tipo.Numero
    ],
    Parámetros: [
      [nombre, Mila.Tipo.Texto]
    ]
  });
  if (Simu.Diseño.modo == "MODULOS") {
    const componente = Simu.Diseño.componente_RegistradoConNombre_("ULTRASONIC", nombre);
    if (componente.esAlgo()) {
      const echo = componente.pines.ECHO;
      const trigger = componente.pines.TRIGGER;
      const sonar = Simu.Diseño.componenteConectado_EnPines_('esUnSonar', {
        [echo]: 'pin_Echo',
        [trigger]: 'pin_Trigger'
      });
      if (sonar.esAlgo()) {
        return sonar.distanciaEnCm();
      }
      return 250; // Ruido
    }
    Simu.Diseño.BOOM(`No hay un sonar registrado con el nombre ${nombre}.`);
  }
  return 0;
};

Simu.Diseño.nodoHtmlDe_ = function(componente) {
  Mila.Contrato({
    Propósito: "Describir el nodo html con el que se dibuja el componente dado en el escenario, o null si no se está dibujando.",
    Parámetros: [
      [componente, Mila.Tipo.Componente]
    ]
  });
  const índice = Object.keys(Simu.Diseño.componentes).findIndex(
    clave => Simu.Diseño.componentes[clave].componente === componente
  );
  const dibujable = Simu.Diseño.escenario ? Simu.Diseño.escenario._lienzo._contenido[índice] : null;
  return (índice >= 0 && dibujable && dibujable._nodoHtml) ? dibujable._nodoHtml : null;
};

Simu.Diseño.rectángulosEnPantallaDeLosDemásComponentes_ = function(componente) {
  Mila.Contrato({
    Propósito: "Describir la lista de rectángulos (en coordenadas de pantalla) que ocupan en el escenario todos los componentes menos el dado.",
    Parámetros: [
      [componente, Mila.Tipo.Componente]
    ]
  });
  return Object.values(Simu.Diseño.componentes)
    .filter(datos => datos.componente && datos.componente !== componente)
    .map(datos => Simu.Diseño.nodoHtmlDe_(datos.componente))
    .filter(nodo => nodo)
    .map(nodo => nodo.getBoundingClientRect());
};

Simu.Diseño.estáOscuro = function(pin) {
  Mila.Contrato({
    Propósito:[
      "Indicar si el nivel de luz medido por el ldr del panel de diseño conectado al pin dado es suficientemente alto como para considerar que está oscuro.",
      Mila.Tipo.Booleano
    ],
    Parámetros: [
      [pin, Mila.Tipo.Texto]
    ]
  });
  if (Simu.Diseño.modo == "MODULOS") {
    const componente = Simu.Diseño.componenteConectado_EnPines_('esUnLdr', {[pin]: 'pin_DO'});
    if (componente.esAlgo()) {
      const nivel = componente.nivelDeLuz();
      console.log(`LDR (pin ${pin}): ${Math.round(nivel*100)}% de luz detectada`);
      return nivel < 0.3;
    }
    Simu.Diseño.BOOM(`No hay un ldr en el pin ${pin}.`);
  }
  return false;
};

Simu.Diseño.luminosidad = function(pin, intensidad) {
  Mila.Contrato({
    Propósito:[
      "Describe el nivel de luz medido por el ldr del panel de diseño conectado al pin dado.",
      Mila.Tipo.Numero
    ],
    Parámetros: [
      [pin, Mila.Tipo.Texto],
      [intensidad, Mila.Tipo.Texto] // PORCENTAJE o RAW
    ]
  });
    if (Simu.Diseño.modo == "MODULOS") {
    const componente = Simu.Diseño.componenteConectado_EnPines_('esUnLdr', {[pin]: 'pin_AO'});
    if (componente.esAlgo()) {
      const nivel = componente.nivelDeLuz();
      // console.log(`LDR (pin ${pin}): ${Math.round(nivel*100)}% de luz detectada`);
      if (intensidad == "PORCENTAJE") {
        return Math.round(nivel*100);
      }
      return Math.round((1-nivel)*1023);
    }
    Simu.Diseño.BOOM(`No hay un ldr en el pin ${pin}.`);
  }
  return 0;
};

Simu.Diseño.Esperar = function(cantidadMilisegundos) {
  Mila.Contrato({
    Propósito:"Simula una espera en la ejecución con la cantidad de milisegundos dada.",
    Parámetros: [
      [cantidadMilisegundos, Mila.Tipo.Numero]
    ]
  });
  if (cantidadMilisegundos < 0) {
    Simu.Diseño.BOOM("No se puede esperar una cantidad negativa de tiempo.");
  } else {
    Simu.DetenerInterpretePor_Milisegundos(cantidadMilisegundos);
  }
};

Simu.Diseño.Decir = function(mensaje) {
  Mila.Contrato({
    Propósito:"Actualizar el panel de diseño para reflejar que se escribió texto en el monitor serial.",
    Parámetros: [
      [mensaje, Mila.Tipo.Texto]
    ]
  });
  if (Simu.Diseño.modo == "MODULOS") {
    const placa = Simu.Diseño.placaEnEscenario();
    if (placa.esAlgo() && placa.tieneLed_('Tx')) {
      placa.EstablecerLed_En_('Tx',true);
    }
    Simu.Diseño.EnviarPorConexiónSerial(mensaje);
    if (placa.esAlgo() && placa.tieneLed_('Tx')) {
      const t = 100;
      Simu.DetenerInterpretePor_Milisegundos(t);
      setTimeout(() => placa.EstablecerLed_En_('Tx',false), t);
    }
  }
};

Simu.Diseño.FinalizarEjecución = function() {
  Mila.Contrato({
    Propósito:"Actualizar el panel de diseño para reflejar que se finalizó la ejecución."
  });
  Simu.Finalizar();
};

Simu.Diseño.BOOM = function(mensaje) {
  Mila.Contrato({
    Propósito:"Actualizar el panel de diseño para reflejar que se produjo un error en la ejecución.",
    Parámetros: [
      [mensaje, Mila.Tipo.Texto]
    ]
  });
  let boom = Simu.Parser.Boom();
  if (boom.esAlgo()) {
    Simu.Boom(boom);
  } else {
    Simu.PantallaBoom(mensaje);
    Simu.Finalizar();
  }
};

Simu.Diseño.SetLedBuiltin = function(valor) {
  Mila.Contrato({
    Propósito:"Actualizar el panel de diseño para reflejar que el led incorporado de la placa principal se encendió (si el valor dado es verdadero) o se apagó (si el valor dado es falso).",
    Parámetros: [
      [valor, Mila.Tipo.Booleano]
    ]
  });
  const placa = Simu.Diseño.placaEnEscenario();
  if (placa.esAlgo() && placa.tieneLedIncorporada()) {
    placa[valor ? 'EncenderLedIncorporada' : 'ApagarLedIncorporada']();
  }
};

Simu.Diseño.SetLed = function(pin, valor, intensidad) {
  Mila.Contrato({
    Propósito:"Actualizar el panel de diseño para reflejar que un led conectado al pin dado se encendió con el valor dado y la intensidad dada.",
    Parámetros: [
      [pin, Mila.Tipo.Texto],
      [valor, Mila.Tipo.O[Mila.Tipo.Texto, Mila.Tipo.Numero]],
      [intensidad, Mila.Tipo.Texto] // BINARIA, PORCENTAJE o RAW
    ]
  });
  if (intensidad == "PORCENTAJE") {
    if (valor < 0) {
      Simu.Diseño.BOOM("No se puede asignar un valor negativo como porcentaje de intensidad de un led.");
      return;
    } else if (valor > 100) {
      Simu.Diseño.BOOM("No se puede asignar un valor mayor a 100 como porcentaje de intensidad de un led.");
      return;
    }
  } else if (intensidad == "RAW") {
    if (valor < 0) {
      Simu.Diseño.BOOM("No se puede asignar un valor negativo como intensidad de un led.");
      return;
    } else if (valor > 255) {
      Simu.Diseño.BOOM("No se puede asignar un valor mayor a 255 como intensidad de un led.");
      return;
    }
  }
  if (Simu.Diseño.modo == "PINES") {
    Simu.Diseño.AsignarValorPin(pin,
      (intensidad == "PORCENTAJE" ? Math.round(valor*2.55) : valor)
    );
    Mila.Pantalla._Redimensionar();
  } else if (Simu.Diseño.modo == "MODULOS") {
    const componente = Simu.Diseño.componenteConectado_EnPines_('esUnLed', {[pin]: 'pin_positivo'});
    if (componente.esAlgo()) {
       componente.EstablecerValorEn_(valor, intensidad);
    } else {
      Simu.Diseño.BOOM(`No hay un led en el pin ${pin}.`);
    }
  }
};

Simu.Diseño.EncenderBuzzer = function(pin, intensidad, valor) {
  Mila.Contrato({
    Propósito:"Actualizar el panel de diseño para reflejar que un buzzer conectado al pin dado se encendió.",
    Parámetros: [
      [pin, Mila.Tipo.Texto],
      [intensidad, Mila.Tipo.Texto] // BINARIA, PORCENTAJE, HERTZ, RAW o NOTA
      [valor, Mila.Tipo.O[Mila.Tipo.Texto, Mila.Tipo.Numero]],
    ]
  });
  // TODO: Usar el campo 'intensidad' para definir correctamente qué sonido reproducir. Puede ser:
    // BINARIA
    // PORCENTAJE (0-100)
    // HERTZ (30-65k)
    // RAW (0-255)
    // NOTA (una nota)
  if (Simu.Diseño.modo == "PINES") {
    Simu.Diseño.AsignarValorPin(pin, "HIGH");
    Mila.Pantalla._Redimensionar();
  } else if (Simu.Diseño.modo == "MODULOS") {
    const componente = Simu.Diseño.componenteConectado_EnPines_('esUnBuzzer', {[pin]: 'pin_positivo'});
    if (componente.esAlgo()) {
      if (intensidad == "BINARIA" && valor == "LOW") {
        Simu.Diseño.ApagarBuzzer(pin);
      } else if (intensidad == "NOTA") {
        componente.TocarNota_(valor);
      } else if (intensidad == "HERTZ") {
        componente.TocarFrecuencia_(valor);
      } else {
        let frecuencia = 2500;
        let volumen = 100;
        if (intensidad == "RAW") {
          volumen = 100 * (valor < componente.mínimoPWM() ? 0 : minimoEntre_Y_(valor, 255)) / 255;
        } else if (intensidad == "PORCENTAJE") {
          volumen = valor < componente.mínimoPorcentaje() ? 0 : minimoEntre_Y_(valor, 100);
        } // else: intensidad == "BINARIA" && valor == "HIGH" (no hay nada que hacer)
        componente.TocarFrecuencia_ConVolumen_(frecuencia, volumen);
      }
    } else {
      Simu.Diseño.BOOM(`No hay un buzzer en el pin ${pin}.`);
    }
  }
};

Simu.Diseño.ApagarBuzzer = function(pin) {
  Mila.Contrato({
    Propósito:"Actualizar el panel de diseño para reflejar que un buzzer conectado al pin dado se apagó.",
    Parámetros: [
      [pin, Mila.Tipo.Texto]
    ]
  });
  if (Simu.Diseño.modo == "PINES") {
    Simu.Diseño.AsignarValorPin(pin, "LOW");
    Mila.Pantalla._Redimensionar();
  } else if (Simu.Diseño.modo == "MODULOS") {
    const componente = Simu.Diseño.componenteConectado_EnPines_('esUnBuzzer', {[pin]: 'pin_positivo'});
    if (componente.esAlgo()) {
       componente.Detener();
    } else {
      Simu.Diseño.BOOM(`No hay un buzzer en el pin ${pin}.`);
    }
  }
};

Simu.Diseño.PosicionarServo = function(pin, ángulo) {
  Mila.Contrato({
    Propósito:"Actualizar el panel de diseño para reflejar que un servo conectado al pin dado se posicionó en el ángulo dado.",
    Parámetros: [
      [pin, Mila.Tipo.Texto],
      [ángulo, Mila.Tipo.Numero]
    ]
  });
  if (Simu.Diseño.modo == "PINES") {
    //
  } else if (Simu.Diseño.modo == "MODULOS") {
    const componente = Simu.Diseño.componenteConectado_EnPines_('esUnServo', {[pin]: 'pin_dato'});
    if (componente.esAlgo()) {
      componente.RotarPataA_Grados(ángulo);
    } else {
      Simu.Diseño.BOOM(`No hay un servo en el pin ${pin}.`);
    }
  }
};

Simu.Diseño.DibujarMatrizLed = function(dibujo, nombre) {
  Mila.Contrato({
    Propósito:"Actualizar el panel de diseño para reflejar que se dibujó el dibujo dado en una matriz de leds con el nombre dado.",
    Parámetros: [
      [dibujo, Mila.Tipo.ListaDe_(Mila.Tipo.Texto)],
      [nombre, Mila.Tipo.Texto]
    ]
  });
  if (Simu.Diseño.modo == "MODULOS") {
    const matriz = Simu.Diseño.matrizLedConNombre_(nombre);
    if (matriz.esAlgo()) {
      matriz.Dibujar_(dibujo);
    } else {
      Simu.Diseño.BOOM(`No hay una matriz led con el nombre ${nombre}.`);
    }
  }
};

Simu.Diseño.matrizLedConNombre_ = function(nombre) {
  Mila.Contrato({
    Propósito:[
      "Describir la matriz led del escenario con el nombre dado o Nada si no hay ninguna.",
      Mila.Tipo.O([Mila.Tipo.ComponenteMatrizLed, Mila.Tipo.Nada])
    ],
    Parámetros: [
      [nombre, Mila.Tipo.Texto]
    ]
  });
  const componente = Simu.Diseño.componente_RegistradoConNombre_("LED_MATRIX", nombre);
  if (componente.esAlgo()) {
    const din = componente.pines.DIN;
    const cs = componente.pines.CS;
    const clk = componente.pines.CLK;
    return Simu.Diseño.componenteConectado_EnPines_('esUnaMatrizDeLeds', {
      [din]: 'pin_DIN',
      [cs]: 'pin_CS',
      [clk]: 'pin_CLK'
    });
  }
  return Mila.Nada;
};

Simu.Diseño.AsignarValorPin = function(pin, valor) {
  Mila.Contrato({
    Propósito:"Actualizar el panel de diseño para reflejar que se asignó el valor dado en el pin dado.",
    Parámetros: [
      [pin, Mila.Tipo.Texto],
      [valor, Mila.Tipo.O([Mila.Tipo.Texto, Mila.Tipo.Numero])]
    ],
    Precondiciones: [
      "El modo de visualización es Pines",
      Simu.ajustes.modoVer == "PINES"
    ]
  });
  if (pin in Simu.Diseño.pinesIO && 'etiqueta' in Simu.Diseño.pinesIO[pin]) {
    Simu.Diseño.pinesIO[pin].valor = valor;
    Simu.Diseño.pinesIO[pin].etiqueta.CambiarTextoA_(valor);
  }
};

Simu.Diseño.ReiniciarValoresPines = function() {
  Mila.Contrato({
    Propósito:"Actualizar el panel de diseño reiniciando los valores de todos los pines.",
    Precondiciones: [
      "El modo de visualización es Pines",
      Simu.ajustes.modoVer == "PINES"
    ]
  });
  for (let pin in Simu.Diseño.pinesIO) {
    Simu.Diseño.pinesIO[pin].valor = "-";
    if ('etiqueta' in Simu.Diseño.pinesIO[pin]) {
      Simu.Diseño.pinesIO[pin].etiqueta.CambiarTextoA_("-");
    }
  }
};

Simu.Diseño.ReiniciarValoresMódulos = function() {
  Mila.Contrato({
    Propósito:"Actualizar el panel de diseño reiniciando los valores de todos los componentes.",
    Precondiciones: [
      "El modo de visualización es Módulos",
      Simu.ajustes.modoVer == "MODULOS"
    ]
  });
  for (let claveModulo in Simu.Diseño.componentes) {
    const modulo = Simu.Diseño.componentes[claveModulo];
    if (modulo.defineLaClave_('componente') && modulo.componente.sabeResponder_('Reiniciar')) {
      modulo.componente.Reiniciar();
    }
  }
};

Simu.Diseño.placaEnEscenario = function() {
  Mila.Contrato({
    Propósito:[
      "Describir la placa que está en el escenario o undefined si todavía no hay ninguna.",
      Mila.Tipo.O([Mila.Tipo.ComponentePlaca, Mila.Tipo.Nada])
    ]
  });
  const datosPlaca = Object.values(Simu.Diseño.componentes).find(
    datos => datos.componente && datos.componente.esUnaPlaca()
  );
  return datosPlaca ? datosPlaca.componente : undefined;
};
Simu.Diseño.componenteConectado_EnPines_ = function(tipo, pines) {
  Mila.Contrato({
    Propósito:[
      "Describir el componente del tipo dado que está conectado a la placa a través de todos los pines dados, o Nada si no hay ninguno. \
      El mapa de pines indica, para cada pin de la placa, a qué pin del componente tiene que estar conectado. \
      Por ejemplo, un sonar conectado a los pines 3 y 6 se pide con ('esUnSonar', {3:'pin_Echo', 6:'pin_Trigger'}).",
      Mila.Tipo.O([Mila.Tipo.Componente, Mila.Tipo.Nada])
    ],
    Parámetros:[
      [tipo, Mila.Tipo.Texto],
      [pines]
    ]
  });
  const placa = Simu.Diseño.placaEnEscenario();
  if (!placa || Object.keys(pines).length == 0) {
    return Mila.Nada;
  }
  const conexiones = Simu.Cables.conexionesPlaca_(placa);
  const candidatos = conexiones.filter(c => c.componente[tipo]());
  for (const candidato of candidatos) {
    const componente = candidato.componente;
    const estáConectadoComoSePide = Object.keys(pines).every(
      pinDeLaPlaca => conexiones.some(c =>
        c.componente === componente && c.pin == `pin_${pinDeLaPlaca}` && c.pinComponente == pines[pinDeLaPlaca]
      )
    );
    if (estáConectadoComoSePide) {
      return componente;
    }
  }
  return Mila.Nada;
};

Simu.Diseño.placas = {
  UNO:{
    pines:{
      0:{analógico:false, pwm:false},
      1:{analógico:false, pwm:false},
      2:{analógico:false, pwm:false},
      3:{analógico:false, pwm:true},
      4:{analógico:false, pwm:false},
      5:{analógico:false, pwm:true},
      6:{analógico:false, pwm:true},
      7:{analógico:false, pwm:false},
      8:{analógico:false, pwm:false},
      9:{analógico:false, pwm:true},
      10:{analógico:false, pwm:true},
      11:{analógico:false, pwm:true},
      12:{analógico:false, pwm:false},
      13:{analógico:false, pwm:false},
      A0:{analógico:true, pwm:false},
      A1:{analógico:true, pwm:false},
      A2:{analógico:true, pwm:false},
      A3:{analógico:true, pwm:false},
      A4:{analógico:true, pwm:false},
      A5:{analógico:true, pwm:false}
    }
  },
  MEGA:{
    pines:{
      0:{analógico:false, pwm:false},
      1:{analógico:false, pwm:false},
      2:{analógico:false, pwm:true},
      3:{analógico:false, pwm:true},
      4:{analógico:false, pwm:true},
      5:{analógico:false, pwm:true},
      6:{analógico:false, pwm:true},
      7:{analógico:false, pwm:true},
      8:{analógico:false, pwm:true},
      9:{analógico:false, pwm:true},
      10:{analógico:false, pwm:true},
      11:{analógico:false, pwm:true},
      12:{analógico:false, pwm:true},
      13:{analógico:false, pwm:true},
      14:{analógico:false, pwm:false},
      15:{analógico:false, pwm:false},
      16:{analógico:false, pwm:false},
      17:{analógico:false, pwm:false},
      18:{analógico:false, pwm:false},
      19:{analógico:false, pwm:false},
      20:{analógico:false, pwm:false},
      21:{analógico:false, pwm:false},
      22:{analógico:false, pwm:false},
      23:{analógico:false, pwm:false},
      24:{analógico:false, pwm:false},
      25:{analógico:false, pwm:false},
      26:{analógico:false, pwm:false},
      27:{analógico:false, pwm:false},
      28:{analógico:false, pwm:false},
      29:{analógico:false, pwm:false},
      30:{analógico:false, pwm:false},
      31:{analógico:false, pwm:false},
      32:{analógico:false, pwm:false},
      33:{analógico:false, pwm:false},
      34:{analógico:false, pwm:false},
      35:{analógico:false, pwm:false},
      36:{analógico:false, pwm:false},
      37:{analógico:false, pwm:false},
      38:{analógico:false, pwm:false},
      39:{analógico:false, pwm:false},
      40:{analógico:false, pwm:false},
      41:{analógico:false, pwm:false},
      42:{analógico:false, pwm:false},
      43:{analógico:false, pwm:false},
      44:{analógico:false, pwm:true},
      45:{analógico:false, pwm:true},
      46:{analógico:false, pwm:true},
      47:{analógico:false, pwm:false},
      48:{analógico:false, pwm:false},
      49:{analógico:false, pwm:false},
      50:{analógico:false, pwm:false},
      51:{analógico:false, pwm:false},
      52:{analógico:false, pwm:false},
      53:{analógico:false, pwm:false},
      A0:{analógico:true, pwm:false},
      A1:{analógico:true, pwm:false},
      A2:{analógico:true, pwm:false},
      A3:{analógico:true, pwm:false},
      A4:{analógico:true, pwm:false},
      A5:{analógico:true, pwm:false},
      A6:{analógico:true, pwm:false},
      A7:{analógico:true, pwm:false},
      A8:{analógico:true, pwm:false},
      A9:{analógico:true, pwm:false},
      A10:{analógico:true, pwm:false},
      A11:{analógico:true, pwm:false},
      A12:{analógico:true, pwm:false},
      A13:{analógico:true, pwm:false},
      A14:{analógico:true, pwm:false},
      A15:{analógico:true, pwm:false}
    }
  },
  NANO:{
    pines:{
      0:{analógico:false, pwm:false},
      1:{analógico:false, pwm:false},
      2:{analógico:false, pwm:false},
      3:{analógico:false, pwm:true},
      4:{analógico:false, pwm:false},
      5:{analógico:false, pwm:true},
      6:{analógico:false, pwm:true},
      7:{analógico:false, pwm:false},
      8:{analógico:false, pwm:false},
      9:{analógico:false, pwm:true},
      10:{analógico:false, pwm:true},
      11:{analógico:false, pwm:true},
      12:{analógico:false, pwm:false},
      13:{analógico:false, pwm:false},
      A0:{analógico:true, pwm:false},
      A1:{analógico:true, pwm:false},
      A2:{analógico:true, pwm:false},
      A3:{analógico:true, pwm:false},
      A4:{analógico:true, pwm:false},
      A5:{analógico:true, pwm:false},
      A6:{analógico:true, pwm:false},
      A7:{analógico:true, pwm:false}
    }
  }
};