(() => {
  const $=id=>document.getElementById(id);
  const session=JSON.parse(localStorage.getItem("safemind_demo_session")||"null");
  if(!session){alert(t("authRequired"));window.location.replace("index.html");return;}
  const key="safemind_data_"+session.email;
  const load=()=>JSON.parse(localStorage.getItem(key)||'{"moods":[],"habits":{},"journal":[],"points":0}');
  let data=load();
  const today=new Date().toISOString().slice(0,10);
  $("profileName").textContent=session.name;$("welcomeName").textContent=session.name.split(" ")[0];
  $("avatarInitial").textContent=(session.name[0]||"S").toUpperCase();
  $("todayDate").textContent=new Date().toLocaleDateString(({pt:"pt-BR",en:"en-US",es:"es-ES",fr:"fr-FR"})[currentLanguage],{day:"numeric",month:"short",year:"numeric"});
  function save(){localStorage.setItem(key,JSON.stringify(data));renderStats();}
  function renderStats(){
    $("pointsValue").textContent=data.points||0;
    $("checkinValue").textContent=data.moods.length;
    const count=Object.values(data.habits[today]||{}).filter(Boolean).length;
    $("habitValue").textContent=count;$("habitCount").textContent=count+"/4";
    document.querySelectorAll(".habit-item input").forEach(input=>input.checked=!!(data.habits[today]||{})[input.value]);
  }
  document.querySelectorAll(".mood-button").forEach(button=>{
    button.addEventListener("click",()=>{
      document.querySelectorAll(".mood-button").forEach(b=>b.classList.remove("selected"));
      button.classList.add("selected");
      data.moods.push({date:today,mood:button.dataset.mood});
      data.points+=5;save();$("moodMessage").textContent=t("moodSaved");
    });
  });
  document.querySelectorAll(".habit-item input").forEach(input=>{
    input.addEventListener("change",()=>{
      if(!data.habits[today])data.habits[today]={};
      const before=!!data.habits[today][input.value];
      data.habits[today][input.value]=input.checked;
      if(input.checked&&!before)data.points+=2;
      if(!input.checked&&before)data.points=Math.max(0,data.points-2);
      save();
    });
  });
  $("saveJournal").addEventListener("click",()=>{
    const text=$("journalText").value.trim();
    if(!text){$("journalMessage").textContent="Escreva algo antes de salvar.";return;}
    data.journal.push({date:today,text});data.points+=3;save();
    $("journalText").value="";$("journalMessage").textContent=t("journalSaved");
  });
  let breathingTimer=null,breathStep=0;
  $("breathingStart").addEventListener("click",()=>{
    if(breathingTimer){clearInterval(breathingTimer);breathingTimer=null;}
    const circle=$("breathCircle"),label=$("breathLabel"),button=$("breathingStart");
    circle.classList.add("active");breathStep=0;
    const update=()=>{
      if(breathStep>=8){clearInterval(breathingTimer);breathingTimer=null;circle.classList.remove("active");label.textContent=t("breathDone");button.textContent=t("startBreathing");return;}
      label.textContent=breathStep%2===0?t("breathIn"):t("breathOut");
      breathStep++;
    };
    update();button.textContent="■";breathingTimer=setInterval(update,4000);
  });
  $("logoutBtn").addEventListener("click",()=>{
    localStorage.removeItem("safemind_demo_session");window.location.href="index.html";
  });
  $("languageSelect").addEventListener("change",e=>applyLanguage(e.target.value));
  window.addEventListener("safemind-language-change",()=>{
    $("todayDate").textContent=new Date().toLocaleDateString(({pt:"pt-BR",en:"en-US",es:"es-ES",fr:"fr-FR"})[currentLanguage],{day:"numeric",month:"short",year:"numeric"});
    renderStats();
  });
  renderStats();
})();
