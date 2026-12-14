(() => {
  "use strict";
  const root = document.querySelector("#tuzla-notable-people");
  if (!root) return;
  const people = [
    {name:"Emir Hadžihafizbegović",role:"GLUMAC",bio:"Glumac rođen u Tuzli; ostvario je zapažene uloge na filmu, televiziji i pozorišnoj sceni.",image:"https://static.klix.ba/media/images/vijesti/og_251109025.jpg?v=2",alt:"Portret glumca Emira Hadžihafizbegovića",source:"https://domaci.film/baza/Osoba.aspx?id=1186",sourceLabel:"Biografija i filmografija"},
    {name:"Davor Janjić",role:"GLUMAC",bio:"Tuzlanski glumac kojeg publika pamti po filmovima „Ovo malo duše“ i „Život sa stricem“.",image:"https://static.slobodnadalmacija.hr/images/slike/2022/11/29/o_23892269_1024.jpg",alt:"Portret glumca Davora Janjića",source:"https://tuzla.info/tuzlaci/",sourceLabel:"Tuzlaci · biografija"},
    {name:"Mirza Delibašić – Kinđe",role:"KOŠARKA",bio:"Rođen u Tuzli 1954. godine. Olimpijski i svjetski prvak; član FIBA Kuće slavnih.",image:"https://admin.princip.news/app/uploads/2025/12/mirza-delibasic.jpg",alt:"Arhivski portret košarkaša Mirze Delibašića",source:"https://about.fiba.basketball/en/fiba-hall-of-fame/hall-of-famers/mirza-delibasic",sourceLabel:"FIBA Kuća slavnih"},
    {name:"Svetlana Ceca Kitić",role:"RUKOMET",bio:"Rukometna legenda rođena u Tuzli, proglašena najboljom rukometašicom svijeta.",image:"https://glossy.espreso.co.rs/data/images/2010/11/29/10/92117_svetlana-ceca-kitic-foto-privatna-arhiva-530820236_sq-s.jpg",alt:"Svetlana Kitić tokom rukometne utakmice",source:"https://tuzla.info/tuzlaci/",sourceLabel:"Tuzlaci · biografija"},
    {name:"Razija Mujanović",role:"KOŠARKA",bio:"Tuzlanska košarkašica, jedna od najtrofejnijih igračica evropske i svjetske košarke.",image:"https://sportsport.ba/assets/pictures/article/737/razija-mujanovic.jpg",alt:"Razija Mujanović drži košarkašku loptu u sportskoj dvorani",source:"https://tztz.ba/ba/razija-mujanovic/",sourceLabel:"Turistička zajednica Tuzle"},
    {name:"Marijan Beneš",role:"BOKS",bio:"Bokser koji je prve sportske korake napravio u tuzlanskoj Slobodi; evropski prvak i sportska ikona.",image:"https://cdn.nezavisne.com/2018/09/750x450/20180904134934_495797.jpg",alt:"Arhivski portret boksera Marijana Beneša",source:"https://www.nezavisne.com/sport/ostali_sportovi/Pogledajte-kako-je-Marijan-Benes-postao-sampion-Evrope/495797",sourceLabel:"Evropsko prvenstvo"}
  ];
  const esc = value => String(value).replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
  root.innerHTML = `
    <div class="tuzla-people-head">
      <span class="tuzla-people-kicker">LJUDI KOJI SU PROSLAVILI TUZLU</span>
      <h2 id="tuzla-notable-people-title">Tuzlanska imena. Velike priče.</h2>
      <p>Glumci i sportske legende čiji su talenat, rad i uspjesi pronijeli ime Tuzle daleko izvan njenih granica.</p>
    </div>
    <div class="tuzla-people-grid">
      ${people.map((person,index)=>`
        <article class="tuzla-person-card">
          <div class="tuzla-person-photo-wrap">
            <img class="tuzla-person-photo" src="${esc(person.image)}" alt="${esc(person.alt)}" loading="lazy" decoding="async">
            <span class="tuzla-person-number">TUZLA · 0${index+1}</span>
            <span class="tuzla-person-tag">${esc(person.role)}</span>
          </div>
          <div class="tuzla-person-copy">
            <h3>${esc(person.name)}</h3>
            <p>${esc(person.bio)}</p>
            <a class="tuzla-person-link" href="${esc(person.source)}" target="_blank" rel="noopener noreferrer">${esc(person.sourceLabel)} <span aria-hidden="true">↗</span></a>
          </div>
        </article>`).join("")}
    </div>
    <p class="tuzla-people-foot">Biografske informacije i dodatno čitanje dostupni su kroz izvore na svakoj kartici. Fotografije su arhivske ili medijske ilustracije; autorska prava pripadaju navedenim izdavačima.</p>
  `;
  root.querySelectorAll(".tuzla-person-photo").forEach(img => img.addEventListener("error", () => {
    const wrap = img.parentElement;
    const initials = (img.alt || "Tuzla").split(/\\s+/).filter(Boolean).slice(0,2).map(part => part[0]).join("").toUpperCase();
    img.remove();
    wrap.classList.add("tuzla-person-photo-missing");
    const fallback = document.createElement("span");
    fallback.className = "tuzla-person-photo-fallback";
    fallback.setAttribute("aria-hidden", "true");
    fallback.textContent = initials;
    wrap.appendChild(fallback);
  }, {once:true}));
})();