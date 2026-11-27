(() => {
  const $ = (id) => document.getElementById(id);
  const modal=$("authModal"), form=$("authForm");
  let authMode="login";
  const getUsers=()=>JSON.parse(localStorage.getItem("safemind_demo_users")||"[]");
  const setUsers=(users)=>localStorage.setItem("safemind_demo_users",JSON.stringify(users));
  // Consulta de CEP independente do login e cadastro
  const homeCepInput = $("homeCepInput");
  const homeCepButton = $("homeCepButton");

  async function consultarCepHome(){
    const cep = homeCepInput.value.replace(/\D/g,"");
    const mensagem = $("homeCepMessage");
    const resultado = $("homeCepResult");

    resultado.classList.add("hidden");

    if(cep.length !== 8){
      mensagem.textContent = "Digite um CEP válido com 8 números.";
      return;
    }

    mensagem.textContent = "Consultando endereço...";

    try{
      const resposta = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
      if(!resposta.ok) throw new Error();

      const endereco = await resposta.json();
      if(endereco.erro){
        mensagem.textContent = "CEP não encontrado. Confira os números.";
        return;
      }

      $("homeStreet").textContent = endereco.logradouro || "Não informado";
      $("homeNeighborhood").textContent = endereco.bairro || "Não informado";
      $("homeCity").textContent = endereco.localidade || "";
      $("homeState").textContent = endereco.uf || "";

      resultado.classList.remove("hidden");
      mensagem.textContent = "Endereço encontrado com sucesso!";
    }catch{
      mensagem.textContent = "Não foi possível consultar. Verifique sua conexão.";
    }
  }

  homeCepInput.addEventListener("input",e=>{
    const numeros = e.target.value.replace(/\D/g,"").slice(0,8);
    e.target.value = numeros.length > 5
      ? numeros.slice(0,5) + "-" + numeros.slice(5)
      : numeros;
  });

  homeCepButton.addEventListener("click",consultarCepHome);

  homeCepInput.addEventListener("keydown",e=>{
    if(e.key === "Enter") consultarCepHome();
  });

  function openModal(mode="login"){
    authMode=mode;modal.classList.add("open");modal.setAttribute("aria-hidden","false");
    $("loginTab").classList.toggle("selected",mode==="login");
    $("registerTab").classList.toggle("selected",mode==="register");
    $("nameLabel").classList.toggle("hidden",mode!=="register");
    $("authTitle").textContent=mode==="login"?t("welcomeBack"):t("register");
    $("authIntro").textContent=mode==="login"?t("loginIntro"):t("createAccount");
    $("authSubmit").textContent=t(mode==="login"?"login":"register");
    $("formMessage").textContent="";
  }
  function closeModal(){modal.classList.remove("open");modal.setAttribute("aria-hidden","true");}
  $("openAuth").addEventListener("click",()=>{ if(localStorage.getItem("safemind_demo_session")) window.location.href="app.html"; else openModal("login"); });
  $("heroRegister").addEventListener("click",()=>openModal("register"));
  $("bottomRegister").addEventListener("click",()=>openModal("register"));
  $("closeAuth").addEventListener("click",closeModal);
  modal.addEventListener("click",e=>{if(e.target===modal)closeModal();});
  $("loginTab").addEventListener("click",()=>openModal("login"));
  $("registerTab").addEventListener("click",()=>openModal("register"));
  form.addEventListener("submit",e=>{
    e.preventDefault();
    const email=$("emailInput").value.trim().toLowerCase();
    const password=$("passwordInput").value;
    const name=$("nameInput").value.trim();
    let users=getUsers();
    if(authMode==="register"){
      if(!name){$("formMessage").textContent=t("yourName");return;}
      if(users.some(u=>u.email===email)){$("formMessage").textContent="Este e-mail já possui um perfil neste navegador.";return;}
      users.push({name,email});setUsers(users);
      localStorage.setItem("safemind_demo_session",JSON.stringify({name,email}));
      $("formMessage").textContent=t("registerSuccess");
    }else{
      const user=users.find(u=>u.email===email);
      if(!user){$("formMessage").textContent=t("userNotFound");return;}
      localStorage.setItem("safemind_demo_session",JSON.stringify(user));
      $("formMessage").textContent=t("loginSuccess");
    }
    setTimeout(()=>{closeModal();window.location.href="app.html";},450);
  });
  $("menuToggle").addEventListener("click",()=>{$("mainNav").classList.toggle("open");});
  document.querySelectorAll("#mainNav a").forEach(a=>a.addEventListener("click",()=>$("mainNav").classList.remove("open")));
  $("languageSelect").addEventListener("change",e=>applyLanguage(e.target.value));
  const particles=$("particles");
  for(let i=0;i<24;i++){
    const p=document.createElement("span");p.className="particle";
    p.style.left=Math.random()*100+"%";p.style.top=Math.random()*100+"%";
    p.style.animationDelay=Math.random()*6+"s";p.style.animationDuration=(5+Math.random()*6)+"s";
    particles.appendChild(p);
  }
  document.querySelectorAll(".feature-action").forEach(button=>button.addEventListener("click",()=>{
    const session=localStorage.getItem("safemind_demo_session");
    if(!session){openModal("login");return;}
    window.location.href="app.html#"+({checkin:"checkin",breathing:"breathing",habits:"habits",progress:"progress"}[button.dataset.feature]);
  }));

})();
