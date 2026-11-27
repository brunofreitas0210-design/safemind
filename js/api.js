// SAFEMIND - CEP E LOCALIZADOR DE SERVICOS
(() => {
  "use strict";

  const campo = document.getElementById("cepInput");
  const botao = document.getElementById("cepButton");
  const mensagem = document.getElementById("cepMessage");
  const resultado = document.getElementById("cepResult");

  if (!campo || !botao || !mensagem || !resultado) return;

  let enderecoAtual = null;
  let coordenadas = null;

  const categorias = {
    hospitais: `
      nwr["amenity"="hospital"];
      nwr["healthcare"="hospital"];
    `,
    psicologos: `
      nwr["healthcare"="psychologist"];
      nwr["healthcare"="psychotherapist"];
      nwr["office"="psychotherapist"];
    `,
    ubs: `
      nwr["amenity"="clinic"];
      nwr["healthcare"="clinic"];
      nwr["healthcare"="centre"];
    `,
    caps: `
      nwr["name"~"CAPS|Centro de Atenção Psicossocial",i];
    `
  };

  function elemento(tag, texto, classe) {
    const el = document.createElement(tag);
    el.textContent = texto;
    if (classe) el.className = classe;
    return el;
  }

  function mostrarMensagem(texto) {
    mensagem.textContent = texto;
  }

  async function consultarCep() {
    const cep = campo.value.replace(/\D/g, "");

    resultado.replaceChildren();
    enderecoAtual = null;
    coordenadas = null;

    if (cep.length !== 8) {
      mostrarMensagem("Digite um CEP válido com 8 números.");
      return;
    }

    botao.disabled = true;
    mostrarMensagem("Consultando CEP...");

    try {
      const resposta = await fetch(
        `https://viacep.com.br/ws/${cep}/json/`
      );

      if (!resposta.ok) {
        throw new Error("Falha na consulta do CEP.");
      }

      const dados = await resposta.json();

      if (dados.erro) {
        mostrarMensagem("CEP não encontrado. Confira os números.");
        return;
      }

      enderecoAtual = dados;

      mostrarMensagem(
        `Endereço encontrado: ${dados.localidade} - ${dados.uf}. Agora escolha o serviço desejado.`
      );

      mostrarEndereco(dados);
      mostrarSelecao();

    } catch (erro) {
      mostrarMensagem(
        "Não foi possível consultar o CEP. Verifique sua conexão."
      );
      console.error("SafeMind ViaCEP:", erro);

    } finally {
      botao.disabled = false;
    }
  }

  function mostrarEndereco(dados) {
    const caixa = document.createElement("div");
    caixa.className = "service-address";

    caixa.appendChild(elemento(
      "h3",
      "Região identificada"
    ));

    caixa.appendChild(elemento(
      "p",
      [dados.logradouro, dados.bairro, dados.localidade, dados.uf]
        .filter(Boolean)
        .join(" — ")
    ));

    resultado.appendChild(caixa);
  }

  function mostrarSelecao() {
    const caixa = document.createElement("div");
    caixa.className = "service-search";

    caixa.appendChild(elemento(
      "h3",
      "Qual atendimento você procura?"
    ));

    const rotulo = elemento("label", "Tipo de serviço");
    rotulo.htmlFor = "serviceType";

    const select = document.createElement("select");
    select.id = "serviceType";

    const opcoes = [
      ["hospitais", "Hospitais"],
      ["psicologos", "Psicólogos e psicoterapeutas"],
      ["ubs", "UBS e unidades de saúde"],
      ["caps", "CAPS e saúde mental"]
    ];

    opcoes.forEach(([valor, nome]) => {
      const opcao = document.createElement("option");
      opcao.value = valor;
      opcao.textContent = nome;
      select.appendChild(opcao);
    });

    const buscar = document.createElement("button");
    buscar.type = "button";
    buscar.className = "btn btn-primary";
    buscar.id = "serviceButton";
    buscar.textContent = "Encontrar serviços próximos";
    buscar.addEventListener("click", buscarServicos);

    caixa.append(rotulo, select, buscar);
    resultado.appendChild(caixa);
  }

  async function localizarRegiao() {
    const url = new URL(
      "https://nominatim.openstreetmap.org/search"
    );

    url.search = new URLSearchParams({
      postalcode: enderecoAtual.cep.replace(/\D/g, ""),
      country: "Brazil",
      format: "jsonv2",
      limit: "1"
    });

    let resposta = await fetch(url);

    if (!resposta.ok) {
      throw new Error("Falha ao localizar o CEP no mapa.");
    }

    let locais = await resposta.json();

    // Se o CEP não for encontrado, tenta localizar a cidade.
    if (!locais.length) {
      const buscaCidade = new URL(
        "https://nominatim.openstreetmap.org/search"
      );

      buscaCidade.search = new URLSearchParams({
        city: enderecoAtual.localidade,
        state: enderecoAtual.uf,
        country: "Brazil",
        format: "jsonv2",
        limit: "1"
      });

      resposta = await fetch(buscaCidade);

      if (!resposta.ok) {
        throw new Error("Falha ao localizar a cidade.");
      }

      locais = await resposta.json();
    }

    if (!locais.length) {
      throw new Error("Localização não encontrada no mapa.");
    }

    return {
      lat: Number(locais[0].lat),
      lon: Number(locais[0].lon)
    };
  }

  async function buscarServicos() {
    const tipo = document.getElementById("serviceType");
    const buscar = document.getElementById("serviceButton");

    if (!enderecoAtual || !tipo || !buscar) return;

    buscar.disabled = true;
    resultado.querySelector(".service-results")?.remove();
    mostrarMensagem("Localizando sua região...");

    try {
      coordenadas = await localizarRegiao();

      mostrarMensagem("Buscando estabelecimentos em um raio de 10 km...");

      const seletores = categorias[tipo.value].replaceAll(
        "nwr[",
        `nwr(around:10000,${coordenadas.lat},${coordenadas.lon})[`
      );

      const consulta = `
        [out:json][timeout:30];
        (
          ${seletores}
        );
        out center tags;
      `;

      const resposta = await fetch(
        "https://overpass-api.de/api/interpreter",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8"
          },
          body: new URLSearchParams({ data: consulta })
        }
      );

      if (!resposta.ok) {
        throw new Error("Serviço de mapas temporariamente indisponível.");
      }

      const dados = await resposta.json();
      exibirResultados(dados.elements || []);

    } catch (erro) {
      mostrarMensagem(
        "Não foi possível realizar a busca. Tente novamente mais tarde."
      );
      console.error("SafeMind localizador:", erro);

    } finally {
      buscar.disabled = false;
    }
  }

  function calcularDistancia(lat1, lon1, lat2, lon2) {
    const rad = valor => valor * Math.PI / 180;
    const dLat = rad(lat2 - lat1);
    const dLon = rad(lon2 - lon1);

    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(rad(lat1)) *
      Math.cos(rad(lat2)) *
      Math.sin(dLon / 2) ** 2;

    return 6371 * 2 * Math.atan2(
      Math.sqrt(a),
      Math.sqrt(1 - a)
    );
  }

  function exibirResultados(locais) {
    const caixa = document.createElement("div");
    caixa.className = "service-results";

    const ordenados = locais.map(local => {
      const lat = Number(local.lat ?? local.center?.lat);
      const lon = Number(local.lon ?? local.center?.lon);

      return {
        local,
        lat,
        lon,
        distancia: calcularDistancia(
          coordenadas.lat,
          coordenadas.lon,
          lat,
          lon
        )
      };
    }).filter(item =>
      Number.isFinite(item.lat) &&
      Number.isFinite(item.lon) &&
      item.distancia <= 10
    ).sort((a, b) => a.distancia - b.distancia);

    if (!ordenados.length) {
      caixa.appendChild(elemento(
        "p",
        "Nenhum estabelecimento dessa categoria foi encontrado nos dados do mapa em um raio de 10 km. Isso não significa que não existam serviços na região."
      ));
      resultado.appendChild(caixa);
      mostrarMensagem("Busca concluída.");
      return;
    }

    caixa.appendChild(elemento(
      "h3",
      `${ordenados.length} estabelecimento(s) encontrado(s)`
    ));

    ordenados.forEach(({ local, lat, lon, distancia }) => {
      const tags = local.tags || {};
      const card = document.createElement("article");
      card.className = "service-card";

      card.appendChild(elemento(
        "h4",
        tags.name || tags.operator || "Estabelecimento sem nome cadastrado"
      ));

      card.appendChild(elemento(
        "p",
        `Distância aproximada: ${distancia.toFixed(1)} km em linha reta`
      ));

      const endereco = [
        tags["addr:street"],
        tags["addr:housenumber"],
        tags["addr:suburb"],
        tags["addr:city"]
      ].filter(Boolean).join(", ");

      card.appendChild(elemento(
        "p",
        endereco || "Endereço não cadastrado no mapa."
      ));

      const telefone = tags.phone || tags["contact:phone"];

      if (telefone) {
        card.appendChild(elemento("p", `Telefone: ${telefone}`));
      }

      const mapa = document.createElement("a");
      mapa.href =
        `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=17/${lat}/${lon}`;
      mapa.target = "_blank";
      mapa.rel = "noopener noreferrer";
      mapa.textContent = "Ver localização no mapa →";

      card.appendChild(mapa);
      caixa.appendChild(card);
    });

    resultado.appendChild(caixa);
    mostrarMensagem("Busca concluída. Confira os estabelecimentos encontrados.");
  }

  botao.addEventListener("click", consultarCep);

  campo.addEventListener("keydown", evento => {
    if (evento.key === "Enter") {
      evento.preventDefault();
      consultarCep();
    }
  });
})();
