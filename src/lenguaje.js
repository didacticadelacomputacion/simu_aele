Mila.Módulo({
  define:"Simu.Lenguaje",
  necesita:["$milascript/base","$pequescript/todo"],
  usa:["disenio"]
});

const tt = Peque.Tokens.texto;

const tid = Peque.Tokens.tokenIdentificador();

const o = Peque.Tokens.disyunción;
const opt = Peque.Tokens.opcional;
const rep = Peque.Tokens.kleene;
const sec = Peque.Tokens.secuencia;
const rec = Peque.Tokens.recursivo;

const P = function(tokens, nodo) {
  return Peque.Parser.Produccion.nueva({tokens, nodo});
};

Simu.Lenguaje.comoPin = function(nodo) {
  switch (nodo.tipoNodo) {
    case 'LiteralNúmero':
      return nodo;
    case 'LiteralNotaMusical':
      let valor = nodo.valor();
      if (valor in Simu.Diseño.placaActual.pines) {
        return Mila.AST.nuevoNodo({
          tipoNodo: "LiteralTexto",
          campos: {valor: valor},
          textoOriginal: nodo.textoOriginal
        });
      }
      // TODO: ver si es un valor
      throw `Pin desconocido: ${valor}`;
    case 'Identificador':
      let nombre = nodo.identificador();
      if (nombre in Simu.Diseño.placaActual.pines) {
        return Mila.AST.nuevoNodo({
          tipoNodo: "LiteralTexto",
          campos: {valor: nombre},
          textoOriginal: nodo.textoOriginal
        });
      }
      // TODO: ver si es un valor
      throw `Pin desconocido: ${nombre}`;
    default:
      return Mila.AST.nuevoNodo({
        tipoNodo: "LiteralTexto",
        campos: {valor: "?"},
        textoOriginal: nodo.textoOriginal
      });
  }
};

Simu.Lenguaje.tiempoAJs = function(cantidad, unidad) {
  let multiplicador = {ms:1,s:1000,mms:0.001}[unidad];
  let nCantidad = Number.parseFloat(cantidad);
  return isNaN(nCantidad) ? `${cantidad}*${multiplicador}` : nCantidad*multiplicador;
};

Simu.Lenguaje.definicionesPrimitivas = {
  // En estos, la función aJs, en lugar de devolver el código Js, registra las configuraciones.
  "SetupMatrizLed":{
    p:P([tt("Configurar"),tt("matriz"),tt("de"),tt("leds"),tid,tt("con"),
      tt("DIN"),tt("en"),rec("EXPRESIÓN"),
      tt("CS"),tt("en"),rec("EXPRESIÓN"),
      tt("CLK"),tt("en"),rec("EXPRESIÓN")
    ],function(tokens, textoOriginal) {
      return Mila.AST.nuevoNodo({
        tipoNodo: "SetupMatrizLed",
        hijos: {nombre:tokens[4],
          pin_DIN:Simu.Lenguaje.comoPin(tokens[8]),
          pin_CS:Simu.Lenguaje.comoPin(tokens[11]),
          pin_CLK:Simu.Lenguaje.comoPin(tokens[14])
        },
        textoOriginal
      });
    }),
    aJs:function(nodo, hijos) {
      Simu.Diseño.RegistrarComponente({
        componente:"LED_MATRIX",
        nombre:Simu.Parser.identificadoresOriginales[hijos.nombre],
        pines:{
          DIN:hijos.pin_DIN,
          CS:hijos.pin_CS,
          CLK:hijos.pin_CLK
        }
      });
    }
  },
  "SetupUltrasonic":{
    p:P([tt("Configurar"),tt("sensor"),tt("de"),tt("ultrasonido"),tid,tt("con"),
      tt("ECHO"),tt("en"),rec("EXPRESIÓN"),
      tt("TRIGGER"),tt("en"),rec("EXPRESIÓN")
    ],function(tokens, textoOriginal) {
      return Mila.AST.nuevoNodo({
        tipoNodo: "SetupUltrasonic",
        hijos: {nombre:tokens[4],
          pin_ECHO:Simu.Lenguaje.comoPin(tokens[8]),
          pin_TRIGGER:Simu.Lenguaje.comoPin(tokens[11])
        },
        textoOriginal
      });
    }),
    aJs:function(nodo, hijos) {
      Simu.Diseño.RegistrarComponente({
        componente:"ULTRASONIC",
        nombre:Simu.Parser.identificadoresOriginales[hijos.nombre],
        pines:{
          ECHO:hijos.pin_ECHO,
          TRIGGER:hijos.pin_TRIGGER
        }
      });
    }
  }
};

Simu.Lenguaje.comandosPrimitivos = {
  "Escribir":{
    p:P([tt("Escribir"),rec("EXPRESIÓN"),tt("en"),rec("EXPRESIÓN")],function(tokens, textoOriginal) {
      return Mila.AST.nuevoNodo({
        tipoNodo: "Escribir",
        hijos: {pin:Simu.Lenguaje.comoPin(tokens[3]),valor:tokens[1]},
        textoOriginal
      });
    }),
    aJs:function(nodo, hijos) {
      let pin = hijos.pin;
      let valor = hijos.valor;
      return `Escribir({pin:${pin},valor:${valor}});`;
    },
    exec:function(parametros) {
      Simu.Diseño.Escribir(parametros.pin, parametros.valor);
    }
  },
  "EncenderLedIncorporada":{
    p:P([tt("Encender"),tt("led"),tt("incorporada")],function(tokens, textoOriginal) {
      return Mila.AST.nuevoNodo({
        tipoNodo: "EncenderLedIncorporada",
        textoOriginal
      });
    }),
    aJs:function(nodo, hijos) {
      let código = `EncenderLedIncorporada({});`;
      return código;
    },
    exec:function(parametros) {
      Simu.Diseño.SetLedBuiltin(true);
    }
  },
  "ApagarLedIncorporada":{
    p:P([tt("Apagar"),tt("led"),tt("incorporada")],function(tokens, textoOriginal) {
      return Mila.AST.nuevoNodo({
        tipoNodo: "ApagarLedIncorporada",
        textoOriginal
      });
    }),
    aJs:function(nodo, hijos) {
      let código = `ApagarLedIncorporada({});`;
      return código;
    },
    exec:function(parametros) {
      Simu.Diseño.SetLedBuiltin(false);
    }
  },
  "EncenderLed":{
    p:P([tt("Encender"),tt("led"),tt("en"),rec("EXPRESIÓN"),
      opt(sec([tt("con"),tt("intensidad"),rec("EXPRESIÓN"),opt(tt("%"))])),
      opt(sec([tt("durante"),rec("EXPRESIÓN"),opt(o([tt("ms"),tt("s"),tt("mms")]))]))
    ],function(tokens, textoOriginal) {
      const hijos = {pin:Simu.Lenguaje.comoPin(tokens[3])};
      let intensidad = "BINARIA";
      let iDuración = 4;
      if (tokens.length > 4 && Peque.Parser.esTokenAtómico(tokens[4]) && tokens[4].texto() == 'con') {
        hijos.valor = tokens[6];
        if (tokens.length > 7 && Peque.Parser.esTokenAtómico(tokens[7]) && tokens[7].texto() == '%') {
          intensidad = "PORCENTAJE";
          iDuración = 8;
        } else {
          intensidad = "RAW";
          iDuración = 7;
        }
      }
      const campos = {intensidad, unidad:'s'};
      if (tokens.length > iDuración && Peque.Parser.esTokenAtómico(tokens[iDuración]) && tokens[iDuración].texto() == 'durante') {
        hijos.cantidad = tokens[iDuración+1];
        campos.unidad = tokens.length > (iDuración+2) ? tokens[iDuración+2].texto() : 's';
      }
      return Mila.AST.nuevoNodo({
        tipoNodo: "EncenderLed",
        campos,
        hijos,
        textoOriginal
      });
    }),
    aJs:function(nodo, hijos) {
      let pin = hijos.pin;
      let intensidad = nodo.intensidad();
      let valor = hijos.defineLaClave_('valor')
        ? hijos.valor
        : '"HIGH"'
      ;
      let código = `EncenderLed({pin:${pin},valor:${valor},intensidad:"${intensidad}"});`;
      if (hijos.defineLaClave_('cantidad')) {
        código += `\nEsperar(${Simu.Lenguaje.tiempoAJs(hijos.cantidad, nodo.unidad())});\nApagarLed(${pin});`;
      }
      return código;
    },
    exec:function(parametros) {
      Simu.Diseño.SetLed(
        parametros.pin,
        parametros.valor,
        parametros.intensidad
      );
    }
  },
  "ApagarLed":{
    p:P([tt("Apagar"),tt("led"),tt("en"),rec("EXPRESIÓN")],function(tokens, textoOriginal) {
      return Mila.AST.nuevoNodo({
        tipoNodo: "ApagarLed",
        hijos: {pin:Simu.Lenguaje.comoPin(tokens[3])},
        textoOriginal
      });
    }),
    exec:function(pin) {
      Simu.Diseño.SetLed(pin, "LOW", "BINARIA");
    }
  },
  "EncenderBuzzer":{
    p:P([tt("Encender"),tt("buzzer"),tt("en"),rec("EXPRESIÓN"),
      opt(o([
        sec([tt("con"),o([tt("intensidad"),tt("frecuencia")]),rec("EXPRESIÓN"),opt(o([tt("%"),tt("hz")]))]),
        sec([tt("tocando"), tt("la"), tt("nota"), rec("EXPRESIÓN")])
      ])),
      opt(sec([tt("durante"), rec("EXPRESIÓN"), opt(o([tt("ms"), tt("s"), tt("mms")]))]))
    ],function(tokens, textoOriginal) {
      const hijos = {pin:Simu.Lenguaje.comoPin(tokens[3])};
      let intensidad = "BINARIA";
      let iDuración = 4;
      if(tokens.length > 4 && Peque.Parser.esTokenAtómico(tokens[4]) && tokens[4].texto() == 'con') {
        hijos.valor = tokens[6];
        iDuración = 7;
        if (tokens.length > 7 && Peque.Parser.esTokenAtómico(tokens[7]) && tokens[7].texto() == '%') {
          intensidad = "PORCENTAJE";
          iDuración = 8;
        } else if (tokens.length > 7 && Peque.Parser.esTokenAtómico(tokens[7]) && tokens[7].texto() == 'hz') {
          intensidad = "HERTZ";
          iDuración = 8;
        } else {
          intensidad = "RAW";
        }
      } else if (tokens.length > 4 && Peque.Parser.esTokenAtómico(tokens[4]) && tokens[4].texto() == 'tocando') {
        hijos.valor = tokens[7];
        intensidad = "NOTA"
        iDuración = 8;
      }
      const campos = {intensidad, unidad:'s'};
      if(tokens.length > iDuración && Peque.Parser.esTokenAtómico(tokens[iDuración]) && tokens[iDuración].texto() == 'durante') {
        hijos.cantidad = tokens[iDuración+1];
        campos.unidad = tokens.length > (iDuración+2) ? tokens[(iDuración+2)].texto() : 's';
      }
      return Mila.AST.nuevoNodo({
        tipoNodo: "EncenderBuzzer",
        campos,
        hijos,
        textoOriginal
      });
    }),
    aJs:function(nodo, hijos) {
      let pin = hijos.pin;
      let intensidad = nodo.intensidad();
      let valor = hijos.defineLaClave_('valor')
        ? hijos.valor
        : '"HIGH"'
      ;
      let código = `EncenderBuzzer({pin:${pin},intensidad:"${intensidad}",valor:${valor}});`;
      if (hijos.defineLaClave_('cantidad')) {
        const duraciónEnMs = Simu.Lenguaje.tiempoAJs(hijos.cantidad, nodo.unidad());
        código += `\nEsperar(${duraciónEnMs});\nApagarBuzzer(${pin});`;
      }
      return código;
    },
    exec:function(parametros) {
      Simu.Diseño.EncenderBuzzer(parametros.pin, parametros.intensidad, parametros.valor);
    }
  },
  "ApagarBuzzer":{
    p:P([tt("Apagar"),tt("buzzer"),tt("en"),rec("EXPRESIÓN")],function(tokens, textoOriginal) {
      return Mila.AST.nuevoNodo({
        tipoNodo: "ApagarBuzzer",
        hijos: {pin:Simu.Lenguaje.comoPin(tokens[3])},
        textoOriginal
      });
    }),
    exec:function(pin) {
      Simu.Diseño.ApagarBuzzer(pin);
    }
  },
  "PosicionarServo":{
    p:P([tt("Posicionar"),tt("servo"),tt("en"),rec("EXPRESIÓN"),tt("a"),rec("EXPRESIÓN"),tt("grados")],function(tokens, textoOriginal) {
      return Mila.AST.nuevoNodo({
        tipoNodo: "PosicionarServo",
        hijos: {pin:Simu.Lenguaje.comoPin(tokens[3]), angulo:tokens[5]},
        textoOriginal
      });
    }),
    aJs:function(nodo, hijos) {
      let pin = hijos.pin;
      let angulo = hijos.angulo;
      return `PosicionarServo({pin:${pin},angulo:${angulo}});`;
    },
    exec:function(parametros) {
      Simu.Diseño.PosicionarServo(parametros.pin, parametros.angulo);
    }
  },
  "DibujarMatrizLed":{
    p:P([tt("Dibujar"),rec("EXPRESIÓN"),tt("en"),tid],function(tokens, textoOriginal) {
      return Mila.AST.nuevoNodo({
        tipoNodo: "DibujarMatrizLed",
        hijos: {dibujo:tokens[1],nombre:tokens[3]},
        textoOriginal
      });
    }),
    aJs:function(nodo, hijos) {
      let dibujo = hijos.dibujo;
      let nombre = `"${hijos.nombre}"`;
      return `DibujarMatrizLed({dibujo:${dibujo},nombre:${nombre}});`;
    },
    exec:function(parametros) {
      Simu.Diseño.DibujarMatrizLed(parametros.dibujo, Simu.Parser.identificadoresOriginales[parametros.nombre]);
    }
  },
  "Esperar":{
    p:P([tt("Esperar"),rec("EXPRESIÓN"),opt(o([tt("ms"),tt("s"),tt("mms")]))],function(tokens, textoOriginal) {
      return Mila.AST.nuevoNodo({
        tipoNodo: "Esperar",
        campos: {unidad:tokens.length > 2 ? tokens[2].texto() : 's'},
        hijos: {cantidad:tokens[1]},
        textoOriginal
      });
    }),
    aJs:function(nodo, hijos) {
      let cantidadMs = Simu.Lenguaje.tiempoAJs(hijos.cantidad, nodo.unidad());
      return `Esperar(${cantidadMs});`;
    },
    exec:function(cantidadMilisegundos) {
      Simu.Diseño.Esperar(cantidadMilisegundos);
    }
  },
  "Decir":{
    p:P([tt("Decir"),rec("EXPRESIÓN")],function(tokens, textoOriginal) {
      return Mila.AST.nuevoNodo({
        tipoNodo: "Decir",
        hijos: {mensaje:tokens[1]},
        textoOriginal
      });
    }),
    exec:function(mensaje) {
      Simu.Diseño.Decir(mensaje);
    }
  },
  "Boom":{
    p:P([tt("Boom"),rec("EXPRESIÓN")],function(tokens, textoOriginal) {
      return Mila.AST.nuevoNodo({
        tipoNodo: "Boom",
        hijos: {mensaje:tokens[1]},
        textoOriginal
      });
    }),
    exec:function(mensaje) {
      Simu.Diseño.BOOM(mensaje);
    }
  },
  "Fin":{
    p:P(tt("Fin"),function(tokens, textoOriginal) {
      return Mila.AST.nuevoNodo({
        tipoNodo: "Fin",
        textoOriginal
      });
    }),
    exec:function() {
      Simu.Diseño.FinalizarEjecución();
    }
  }
};

Simu.Lenguaje.expresionesPrimitivas = {
  "lecturaDigital":{
    p:P([tt("lectura"),tt("digital"),tt("en"),rec("EXPRESIÓN")],function(tokens, textoOriginal) {
      return Mila.AST.nuevoNodo({
        tipoNodo: "lecturaDigital",
        hijos: {pin:Simu.Lenguaje.comoPin(tokens[3])},
        textoOriginal
      });
    }),
    exec:function(pin) {
      return Simu.Diseño.lecturaDigital(pin);
    }
  },
  "lecturaAnalogica":{
    p:P([tt("lectura"),tt("analógica"),tt("en"),rec("EXPRESIÓN")],function(tokens, textoOriginal) {
      return Mila.AST.nuevoNodo({
        tipoNodo: "lecturaAnalogica",
        hijos: {pin:Simu.Lenguaje.comoPin(tokens[3])},
        textoOriginal
      });
    }),
    exec:function(pin) {
      return Simu.Diseño.lecturaAnalogica(pin);
    }
  },
  "distanciaLite":{
    p:P([tt("distancia"),rec("EXPRESIÓN"),tt("a"),rec("EXPRESIÓN")],function(tokens, textoOriginal) {
      return Mila.AST.nuevoNodo({
        tipoNodo: "distanciaLite",
        hijos: {echo:Simu.Lenguaje.comoPin(tokens[1]),trigger:Simu.Lenguaje.comoPin(tokens[3])},
        textoOriginal
      });
    }),
    aJs:function(nodo, hijos) {
      let echo = hijos.echo;
      let trigger = hijos.trigger;
      return `distanciaLite({echo:${echo},trigger:${trigger}})`;
    },
    exec:function(parametros) {
      return Simu.Diseño.distanciaLite(parametros.echo, parametros.trigger);
    }
  },
  "distanciaConfig":{
    p:P([tt("distancia"),tt("con"),tt("sensor"),tt("de"),tt("ultrasonido"),tid],function(tokens, textoOriginal) {
      return Mila.AST.nuevoNodo({
        tipoNodo: "distanciaConfig",
        hijos: {echo:Simu.Lenguaje.comoPin(tokens[1]),trigger:Simu.Lenguaje.comoPin(tokens[3])},
        textoOriginal
      });
    }),
    aJs:function(nodo, hijos) {
      let nombre = `"${hijos.nombre}"`;
      return `distanciaConfig({nombre:${nombre}})`;
    },
    exec:function(parametros) {
      return Simu.Diseño.distanciaConfig(parametros.nombre);
    }
  },
  "estáOscuro":{
    p:P([tt("está"),o([tt("oscuro"),tt("iluminado")]),tt("en"),rec("EXPRESIÓN")],function(tokens, textoOriginal) {
      return Mila.AST.nuevoNodo({
        tipoNodo: "estáOscuro",
        campos: {neg:tokens[1].texto() == "oscuro"},
        hijos: {pin:Simu.Lenguaje.comoPin(tokens[3])},
        textoOriginal
      });
    }),
    aJs:function(nodo, hijos) {
      return `${nodo.neg() ? "" : "!"}estáOscuro(${hijos.pin})`;
    },
    exec:function(pin) {
      return Simu.Diseño.estáOscuro(pin);
    }
  },
  "luminosidad":{
    p:P([tt("nivel"),tt("de"),tt("luz"),tt("en"),rec("EXPRESIÓN")],function(tokens, textoOriginal) {
      return Mila.AST.nuevoNodo({
        tipoNodo: "luminosidad",
        campos: {intensidad:"RAW"},
        hijos: {pin:Simu.Lenguaje.comoPin(tokens[4])},
        textoOriginal
      });
    }),
    aJs:function(nodo, hijos) {
      return `luminosidad({pin:${hijos.pin}, intensidad:"${nodo.intensidad()}"})`;
    },
    exec:function(parametros) {
      return Simu.Diseño.luminosidad(parametros.pin, parametros.intensidad);
    }
  },
  "luminosidadPorcentaje":{
    p:P([tt("porcentaje"),tt("de"),tt("luminosidad"),tt("en"),rec("EXPRESIÓN")],function(tokens, textoOriginal) {
      return Mila.AST.nuevoNodo({
        tipoNodo: "luminosidad",
        campos: {intensidad:"PORCENTAJE"},
        hijos: {pin:Simu.Lenguaje.comoPin(tokens[4])},
        textoOriginal
      });
    })
  }
};

Simu.Lenguaje.mapaPrimitivas = {};
for (let k in Simu.Lenguaje.comandosPrimitivos) {
  if ('exec' in Simu.Lenguaje.comandosPrimitivos[k]) {
    Simu.Lenguaje.mapaPrimitivas[k] = Simu.Lenguaje.comandosPrimitivos[k].exec;
  }
};
for (let k in Simu.Lenguaje.expresionesPrimitivas) {
  if ('exec' in Simu.Lenguaje.expresionesPrimitivas[k]) {
    Simu.Lenguaje.mapaPrimitivas[k] = Simu.Lenguaje.expresionesPrimitivas[k].exec;
  }
};