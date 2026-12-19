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

Simu.Interprete._Interprete.prototype.CargarCodigo = function(codigo) {
  this.codigo = codigo;
  this.interprete = new Interpreter(codigo, this.api);
  this.estado = Simu.Interprete.Estado.Listo;
};

Simu.Interprete._Interprete.prototype.Ejecutar = function() {
  this._ejecucionesPeriódicas = {};
  this.estado = Simu.Interprete.Estado.Ejecutando;
  Simu.Diseño.IniciarEjecución();
  setTimeout(this.DarPaso.bind(this), 1);
};

Simu.Interprete._Interprete.prototype.DarPaso = function() {
  if (this.estado.esIgualA_(Simu.Interprete.Estado.Ejecutando)) {
    this.interprete.step();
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
  this.estado = Simu.Interprete.Estado.Detenido;
  delete this._ejecucionesPeriódicas;
};

Simu.Interprete._Interprete.prototype.Pausar = function() {
  this.estado = Simu.Interprete.Estado.Pausado;
};

Simu.Interprete._Interprete.prototype.Continuar = function() {
  if (this.estado.esIgualA_(Simu.Interprete.Estado.Pausado)) {
    this.Ejecutar();
  }
};

Simu.Interprete._Interprete.prototype.enEjecución = function() {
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