Mila.Módulo({
  define:"Simu.Interprete",
  necesita:["$milascript/base"],
  usaJs:["acorn_interpreter"]
});

Simu.Interprete.Estado = Mila.Tipo.Variante("Estado",
  ["Vacio","Listo","Ejecutando","Pausado","Detenido","Finalizado"]
);

Simu.Interprete._Interprete = function Interprete(api={}) {
  this.estado = Simu.Interprete.Estado.Vacio;
  this.CargarAPI(api);
};

Mila.Tipo.Registrar({
  nombre:"Interprete",
  prototipo:Simu.Interprete._Interprete
});

Simu.Interprete.nuevo = function(api={}) {
  const nuevo = new Simu.Interprete._Interprete(api);
  return nuevo;
};

Simu.Interprete._Interprete.prototype.CargarAPI = function(api) {
  this.api = function(interprete, entorno) {
    for (let k in api) {
      interprete.setProperty(entorno, k, Simu.Interprete._funcionApi(interprete, api[k]));
    }
  };
};

Simu.Interprete._Interprete.prototype.CargarCodigo = function(código) {
  Mila.Contrato({
    Propósito: "Cargar el código dado en este intérprete.",
    Parámetros: [
      [código, Mila.Tipo.Texto]
    ]
  });
  this.codigo = código;
  this.ReiniciarEstado();
};

Simu.Interprete._Interprete.prototype.Ejecutar = function() {
  Mila.Contrato({
    Propósito: "Iniciar la ejecución de este intérprete."
  });
  this._ejecucionesPeriódicas = {};
  this.Pausar();
  this.Continuar();
};

Simu.Interprete._Interprete.prototype.DarPaso = function() {
  Mila.Contrato({
    Propósito: "Ejecutar un paso en este intérprete.",
    Precondiciones: [
      "Este intérprete se está ejecutando.",
      this.estado.esIgualA_(Simu.Interprete.Estado.Ejecutando)
    ]
  });
  this.interprete.step();
  if (this.estado.esIgualA_(Simu.Interprete.Estado.Ejecutando)) {
    this._ejecucionesPeriódicas.ConCadaParClaveValor((clave, valor) => {
      valor.restantes --;
      if (valor.restantes <= 0) {
        valor.restantes = valor.nPasos;
        valor.f();
      }
    })
    setTimeout(this.DarPaso.bind(this), 1);
  }
};

Simu.Interprete._Interprete.prototype.Detener = function() {
  Mila.Contrato({
    Propósito: "Detener la ejecución de este intérprete."
  });
  this.estado = Simu.Interprete.Estado.Detenido;
  delete this._ejecucionesPeriódicas;
};

Simu.Interprete._Interprete.prototype.ReiniciarEstado = function() {
  Mila.Contrato({
    Propósito: "Reiniciar el estado de este intérprete (vuelve a iniciar el código desde el principio)."
  });
  this.interprete = new Interpreter(this.codigo, this.api);
  this.estado = Simu.Interprete.Estado.Listo;
};

Simu.Interprete._Interprete.prototype.Pausar = function() {
  Mila.Contrato({
    Propósito: "Pausar la ejecución de este intérprete."
  });
  this.estado = Simu.Interprete.Estado.Pausado;
};

Simu.Interprete._Interprete.prototype.Continuar = function() {
  Mila.Contrato({
    Propósito: "Continuar la ejecución de este intérprete."
  });
  if (this.estado.esIgualA_(Simu.Interprete.Estado.Pausado)) {
    this.estado = Simu.Interprete.Estado.Ejecutando;
    setTimeout(this.DarPaso.bind(this), 1);
  }
};

Simu.Interprete._Interprete.prototype.enEjecución = function() {
  Mila.Contrato({
    Propósito: "Indicar si este intérprete está en ejecución."
  });
  return this.estado.esIgualA_(Simu.Interprete.Estado.Ejecutando) ||
    this.estado.esIgualA_(Simu.Interprete.Estado.Pausado);
};

Simu.Interprete._Interprete.prototype.RegistrarEjecuciónPeriódica = function(clave, f, nPasos) {
  this._ejecucionesPeriódicas[clave] = {
    nPasos, f, restantes:nPasos
  };
};

Simu.Interprete._Interprete.prototype.DetenerEjecuciónPeriódica = function(clave) {
  delete this._ejecucionesPeriódicas[clave];
};

Simu.Interprete._funcionApi = function(interprete, funcionOriginal) {
  return interprete.createNativeFunction(function(parametroOriginal) {
    return funcionOriginal(interprete.pseudoToNative(parametroOriginal));
  });
}