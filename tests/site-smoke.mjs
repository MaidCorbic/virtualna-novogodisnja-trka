import { chromium, devices } from "playwright";
import assert from "node:assert/strict";

const base = process.env.BASE_URL || "http://127.0.0.1:4173/virtualna-novogodisnja-trka/";
const browser = await chromium.launch({ headless: true });
const failures = [];
function windowWidthForLabel(label) {
  if (label === "desktop") return 1440;
  if (label === "desktop-compact") return 1024;
  if (label === "desktop-tablet") return 820;
  if (label === "mobile-iphone") return 390;
  const match = label.match(/^mobile-(\d+)$/);
  return match ? Number(match[1]) : 0;
}

async function ensureThemeControlVisible(page, selector, menuSelector, label) {
  const control=page.locator(selector);
  if(await control.isVisible()) return control;
  const menu=page.locator(menuSelector);
  if(await menu.isVisible() && await menu.getAttribute("aria-expanded")!=="true") await menu.click();
  await control.waitFor({state:"visible",timeout:5000});
  assert.equal(await control.isVisible(),true,label+": theme control is reachable");
  return control;
}

async function inspectPublicThemeSwitching(page,label) {
  assert.equal(await page.locator("html").getAttribute("data-theme"),"light",label+": page starts in light theme");
  assert.equal(await page.locator("html").getAttribute("data-palette"),"light",label+": page starts in light palette");
  for(const expected of ["dark","light"]) {
    // The site switches its full palette directly from the header control.
    const toggle=await ensureThemeControlVisible(page,"#theme-toggle",".menu-toggle",label);
    await toggle.click();
    await page.waitForFunction(theme=>document.documentElement.getAttribute("data-theme")===theme && document.documentElement.getAttribute("data-palette")===theme,expected);
    // Force style/layout calculation after the menu updates both theme attributes;
    // otherwise the first computed-style read starts CSS transitions at audit time.
    await page.evaluate(()=>{
      const fields=[...document.querySelectorAll("#registracijski-obrazac input:not([type=checkbox]),#registracijski-obrazac select,#dostava-aktivnosti input:not([type=checkbox]),#dostava-aktivnosti select,#provjera-statusa input")];
      for(const field of fields) {
        const style=getComputedStyle(field);
        void style.color;void style.backgroundColor;void style.borderColor;
      }
      const textSelectors=[
        ".site-header .brand-copy strong",".hero-copy h1",".hero-event-card h2",".hero-event-card p",
        ".quick-facts .fact-item strong",".quick-facts .fact-item small",".section-heading h2",".step-card h3",
        ".step-card p",".activity-tile-premium strong",".activity-tile-premium small",".registration-card-heading h2",
        ".registration-cta-copy h2",".registration-cta-copy .section-kicker",".registration-cta-copy > p",".registration-cta-benefits li",".registration-cta-recognition",".finisher-award-label","#organizator .section-kicker",
        ".finisher-award-copy h3",".finisher-award-copy p","#organizator .organizer-copy h2","#organizator .organizer-copy > p","#organizator .organizer-points li",
        ".registration-field > span",".leaderboard-heading h3",".faq-item summary",".contact-copy h2"
      ];
      for(const selector of textSelectors) {
        for(const node of document.querySelectorAll(selector)) {
          if(node.getClientRects().length&&!node.closest("[hidden]")) {
            const style=getComputedStyle(node);
            void style.color;void style.backgroundColor;
          }
        }
      }
      const themeToggle=document.querySelector("#theme-toggle");
      if(themeToggle) {
        const style=getComputedStyle(themeToggle);
        void style.color;void style.backgroundColor;void style.backgroundImage;
      }
      void document.documentElement.offsetHeight;
    });
    await page.waitForTimeout(1100); // sample after all theme transitions have finished
    const audit=await page.evaluate(()=>{
      const parse=value=>{const parts=String(value||"").match(/[\d.]+/g);return parts&&parts.length>=3?[+parts[0],+parts[1],+parts[2],parts.length>3?+parts[3]:1]:null;};
      const composite=(front,back)=>front?[0,1,2].map(i=>front[i]*front[3]+back[i]*(1-front[3])).concat(1):back;
      const lum=c=>{const a=c.slice(0,3).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*a[0]+.7152*a[1]+.0722*a[2];};
      const ratio=(a,b)=>{const x=lum(a),y=lum(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
      const bodyStyle=getComputedStyle(document.body),bodyBg=parse(bodyStyle.backgroundColor)||[12,23,39,1];
      const bgBehind=node=>{
        const chain=[];
        for(let n=node;n&&n!==document.documentElement;n=n.parentElement){chain.push(n);if(n===document.body)break;}
        let bg=bodyBg;
        for(const n of chain.reverse()){const value=parse(getComputedStyle(n).backgroundColor);if(value&&value[3]>0)bg=composite(value,bg);}
        return bg;
      };
      // A single backgroundColor sample cannot represent a gradient surface.
      // Avoid false failures here; these need a per-pixel visual audit.
      const hasGradientSurface=node=>{
        for(let current=node;current&&current!==document.body;current=current.parentElement){
          const image=getComputedStyle(current).backgroundImage;
          if(image&&image!=="none"&&image.includes("gradient"))return true;
        }
        return false;
      };
      const selectors=[".site-header .brand-copy strong",".hero-copy h1",".hero-event-card h2",".hero-event-card p",
        ".quick-facts .fact-item strong",".quick-facts .fact-item small",".section-heading h2",".step-card h3",
        ".step-card p",".activity-tile-premium strong",".activity-tile-premium small",".registration-card-heading h2",
        ".registration-cta-copy h2",".registration-cta-copy .section-kicker",".registration-cta-copy > p",
        ".registration-cta-benefits li",".registration-cta-recognition",".finisher-award-label",
        ".finisher-award-copy h3",".finisher-award-copy p","#organizator .section-kicker",
        "#organizator .organizer-copy h2","#organizator .organizer-copy > p","#organizator .organizer-points li",
        ".registration-field > span",".leaderboard-heading h3",".faq-item summary",".contact-copy h2"];
      const textChecks=[];
      for(const selector of selectors){
        const node=[...document.querySelectorAll(selector)].find(el=>el.getClientRects().length&&!el.closest("[hidden]"));
        if(!node||hasGradientSurface(node))continue;
        const s=getComputedStyle(node),fg=parse(s.color),bg=bgBehind(node);
        if(!fg||!bg)continue;
        const size=parseFloat(s.fontSize)||14,weight=parseInt(s.fontWeight,10)||400;
        const required=size>=24||(size>=18&&weight>=700)?3:4.5;
        textChecks.push({selector,ratio:+ratio(fg,bg).toFixed(2),required,color:s.color,background:"rgb("+bg.slice(0,3).map(Math.round).join(",")+")"});
      }
      const themeButton=document.querySelector("#theme-toggle"),buttonStyle=themeButton?getComputedStyle(themeButton):null;
      const buttonFg=buttonStyle?parse(buttonStyle.color):null,buttonBg=themeButton?bgBehind(themeButton):null;
      const buttonGradientColors=buttonStyle?.backgroundImage&&buttonStyle.backgroundImage!=="none"
        ? (buttonStyle.backgroundImage.match(/#[0-9a-f]{3,8}|rgba?[(][^)]*[)]/gi)||[]).map(parse).filter(Boolean)
        : [];
      const buttonContrastStops=buttonFg
        ? (buttonGradientColors.length?buttonGradientColors.map(color=>+ratio(buttonFg,color).toFixed(2)):(buttonBg?[+ratio(buttonFg,buttonBg).toFixed(2)]:[]))
        : [];
      const buttonContrast=buttonContrastStops.length?Math.min(...buttonContrastStops):null;
      const inputs=[...document.querySelectorAll("#registracijski-obrazac input:not([type=checkbox]),#registracijski-obrazac select,#dostava-aktivnosti input:not([type=checkbox]),#dostava-aktivnosti select,#provjera-statusa input")];
      const inputChecks=inputs.filter(el=>el.getClientRects().length).slice(0,4).map(el=>{
        const s=getComputedStyle(el),fg=parse(s.color),bg=parse(s.backgroundColor);
        return{tag:el.tagName,name:el.getAttribute("name"),ratio:fg&&bg?+ratio(fg,bg).toFixed(2):null,color:s.color,background:s.backgroundColor,
          inlineStyle:el.getAttribute("style"),backgroundImage:s.backgroundImage};
      });
      const probe=document.querySelector('#registracijski-obrazac #registration-form input[name="full_name"]');
      const matchedBackgroundRules=[];
      if(probe){
        const collect=(rules,source)=>{
          for(const rule of rules){
            if(rule.selectorText&&rule.style){
              let matches=false;
              try{matches=probe.matches(rule.selectorText)}catch{}
              const bg=rule.style.getPropertyValue("background")||rule.style.getPropertyValue("background-color");
              if(matches&&bg&&matchedBackgroundRules.length<100)matchedBackgroundRules.push({
                source,selector:rule.selectorText,background:bg,
                important:rule.style.getPropertyPriority("background")||rule.style.getPropertyPriority("background-color")
              });
            }
            if(rule.cssRules){
              if(rule.conditionText&&typeof matchMedia==="function"&&!matchMedia(rule.conditionText).matches)continue;
              collect(rule.cssRules,source);
            }
          }
        };
        for(const sheet of document.styleSheets){
          try{collect(sheet.cssRules,sheet.href||"inline")}catch{}
        }
      }
      const inlineStyleElement=document.getElementById("dark-registration-form-contrast");
      const inlineStyleRules=[];
      try{
        for(const rule of inlineStyleElement?.sheet?.cssRules||[]){
          inlineStyleRules.push(rule.cssText);
          if(rule.cssRules)for(const nested of rule.cssRules)inlineStyleRules.push(nested.cssText);
        }
      }catch(error){inlineStyleRules.push("CSSOM_ERROR "+String(error));}
      const formStyleDebug={
        found:Boolean(probe),
        parentForm:probe?.form?.id||null,
        fieldClass:probe?.parentElement?.className||null,
        matchesDarkSelector:probe?.matches('html[data-theme="dark"][data-palette="dark"] #registracijski-obrazac #registration-form input[name="full_name"]')||false,
        matchesFieldSelector:probe?.matches('html[data-theme="dark"][data-palette="dark"] #registracijski-obrazac .registration-field input')||false,
        viewportWidth:window.innerWidth,
        min701:matchMedia("(min-width:701px)").matches,
        panelSubtle:getComputedStyle(document.documentElement).getPropertyValue("--panel-subtle").trim(),
        formPanelSubtle:probe?getComputedStyle(probe.parentElement?.parentElement||probe).getPropertyValue("--panel-subtle").trim():null,
        fieldPanelSubtle:probe?getComputedStyle(probe).getPropertyValue("--panel-subtle").trim():null,
        computedBackground:probe?getComputedStyle(probe).backgroundColor:null,
        transition:probe?getComputedStyle(probe).transition:null,
        transitionDuration:probe?getComputedStyle(probe).transitionDuration:null,
        transitionProperty:probe?getComputedStyle(probe).transitionProperty:null,
        animationName:probe?getComputedStyle(probe).animationName:null,
        activeAnimations:probe?probe.getAnimations().map(animation=>({playState:animation.playState,currentTime:animation.currentTime,duration:animation.effect?.getTiming?.().duration})):[],
        inlineThemeStyle:Boolean(inlineStyleElement),
        inlineStyleSheetRules:inlineStyleRules,
        matchedBackgroundRules,
        sheets:[...document.styleSheets].map(sheet=>({href:sheet.href||"inline",disabled:sheet.disabled,accessible:(()=>{try{return sheet.cssRules.length}catch{return false}})()}))
      };
      const socials=[...document.querySelectorAll(".site-header .mobile-header-social a")].map(el=>{
        const s=getComputedStyle(el),svg=el.querySelector("svg"),r=el.getBoundingClientRect();
        return{background:s.backgroundColor,color:s.color,radius:s.borderRadius,width:r.width,height:r.height,svgColor:svg?getComputedStyle(svg).color:null};
      });
      const access=document.querySelector(".site-header #nav-a11y-open"),as=access?getComputedStyle(access):null;
      const nav=document.querySelector("#glavna-navigacija"),ns=nav?getComputedStyle(nav):null,firstLink=nav?.querySelector("a");
      return{
        theme:document.documentElement.getAttribute("data-theme"),
        palette:document.documentElement.getAttribute("data-palette"),
        bodyColor:bodyStyle.color,bodyBackground:bodyStyle.backgroundColor,
        bodyContrast:+ratio(parse(bodyStyle.color)||[232,238,246],bodyBg).toFixed(2),
        nav:{display:ns?.display,background:ns?.backgroundColor,linkColor:firstLink?getComputedStyle(firstLink).color:null},
        themeButton:{pressed:themeButton?.getAttribute("aria-pressed"),label:document.querySelector("#theme-toggle-label")?.textContent.trim(),color:buttonStyle?.color,background:buttonStyle?.backgroundColor,backgroundImage:buttonStyle?.backgroundImage,contrast:buttonContrast,contrastStops:buttonContrastStops},
        textChecks,weakText:textChecks.filter(x=>x.ratio+.01<x.required),
        inputChecks,formStyleDebug,weakInputs:inputChecks.filter(x=>x.ratio!==null&&x.ratio<4.5),
        socials,accessibility:as?{background:as.backgroundColor,backgroundImage:as.backgroundImage,color:as.color,radius:as.borderRadius,width:access.getBoundingClientRect().width,height:access.getBoundingClientRect().height,svgStroke:access.querySelector("svg")?getComputedStyle(access.querySelector("svg")).stroke:null}:null,
        overflow:{width:document.documentElement.clientWidth,scrollWidth:document.documentElement.scrollWidth}
      };
    });
    console.log("FORM_STYLE_DEBUG "+label+" "+JSON.stringify(audit.formStyleDebug));
    assert.equal(audit.theme,expected,label+": public theme state updates to "+expected);
    assert.equal(audit.palette,expected,label+": public colour palette remains synchronized with the theme");
    assert.equal(audit.themeButton.pressed,String(expected==="dark"),label+": public theme aria-pressed matches state");
    assert.ok(audit.bodyContrast>=4.5,label+": body text remains readable: "+JSON.stringify(audit));
    assert.ok(!audit.weakText.length,label+": text contrast is maintained: "+JSON.stringify(audit.weakText));
    assert.ok(!audit.weakInputs.length,label+": form control text remains readable: "+JSON.stringify(audit.weakInputs));
    assert.ok(audit.overflow.scrollWidth<=audit.overflow.width+1,label+": theme switch introduces no horizontal overflow");
    if(expected==="dark"){
      if(audit.themeButton.contrast!==null)assert.ok(audit.themeButton.contrast>=4.5,label+": theme switch remains legible: "+JSON.stringify(audit.themeButton));
      if(windowWidthForLabel(label)>0&&windowWidthForLabel(label)<=760){
        assert.equal(audit.socials.length,2,label+": both mobile social shortcuts are present");
        assert.ok(audit.socials.every(x=>x.background==="rgb(244, 246, 248)"&&x.svgColor==="rgb(8, 13, 20)"&&x.radius==="50%"&&x.width>=31&&x.height>=31),
          label+": social shortcuts have white circles and black SVG glyphs: "+JSON.stringify(audit.socials));
        assert.ok(audit.accessibility&&audit.accessibility.backgroundImage.includes("linear-gradient")&&audit.accessibility.color==="rgb(16, 39, 68)"&&audit.accessibility.svgStroke==="rgb(16, 39, 68)"&&audit.accessibility.radius==="50%"&&audit.accessibility.width>=31&&audit.accessibility.height>=31,
          label+": accessibility shortcut is a gold circle beside Instagram: "+JSON.stringify(audit.accessibility));
      }
    }
    if(expected==="dark"&&(label==="desktop"||label==="mobile-iphone")){
      await page.evaluate(()=>window.scrollTo({top:0,behavior:"instant"}));
      await page.screenshot({path:"artifacts/theme-"+label+"-dark.png",fullPage:true});
    }
    console.log("THEME_AUDIT "+label+" "+expected+" "+JSON.stringify(audit));
  }
  assert.equal(await page.evaluate(()=>localStorage.getItem("race-theme")),"light",label+": public theme preference persists after toggling back");
}

async function inspectAdminThemeSwitching(page,label) {
  const toggle=page.locator("#admin-theme-toggle");
  await toggle.waitFor({state:"visible",timeout:5000});
  assert.equal(await page.locator("html").getAttribute("data-admin-theme"),"light",label+": admin starts in light theme");
  for(const expected of ["dark","light"]){
    await toggle.click();
    await page.waitForFunction(theme=>document.documentElement.getAttribute("data-admin-theme")===theme,expected);
    await page.waitForTimeout(250); // sample the settled palette, not the first animation frame
    const audit=await page.evaluate(()=>{
      const parse=value=>{
        const v=String(value||"").trim();
        const rgb=v.match(/[\d.]+/g);
        if(rgb&&rgb.length>=3)return[+rgb[0],+rgb[1],+rgb[2],rgb.length>3?+rgb[3]:1];
        const hex=v.match(/^#([0-9a-f]{3,8})$/i);
        if(hex){
          let h=hex[1];
          if(h.length===3||h.length===4)h=[...h].map(c=>c+c).join("");
          if(h.length===6||h.length===8)return[parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16),h.length===8?parseInt(h.slice(6,8),16)/255:1];
        }
        return null;
      };
      const composite=(front,back)=>front?[0,1,2].map(i=>front[i]*front[3]+back[i]*(1-front[3])).concat(1):back;
      const lum=c=>{const x=c.slice(0,3).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*x[0]+.7152*x[1]+.0722*x[2];};
      const contrast=(a,b)=>{const x=lum(a),y=lum(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
      const rootStyle=getComputedStyle(document.documentElement);
      const fallback=parse(rootStyle.getPropertyValue("--admin-bg"))||[242,245,249,1];
      const effectiveBackground=node=>{
        const chain=[];
        for(let current=node;current&&current!==document.documentElement;current=current.parentElement)chain.push(current);
        let background=fallback;
        for(const current of chain.reverse()){
          const color=parse(getComputedStyle(current).backgroundColor);
          if(color&&color[3]>.001)background=composite(color,background);
        }
        return background;
      };
      const get=selector=>{
        const el=document.querySelector(selector);if(!el)return null;
        const s=getComputedStyle(el),fg=parse(s.color),bg=effectiveBackground(el),r=el.getBoundingClientRect();
        return{color:s.color,background:s.backgroundColor,effectiveBackground:"rgb("+bg.slice(0,3).map(Math.round).join(",")+")",
          contrast:fg?+contrast(fg,bg).toFixed(2):null,left:r.left,right:r.right};
      };
      return{theme:document.documentElement.getAttribute("data-admin-theme"),body:get("body"),heading:get("#login-panel h1"),intro:get("#login-panel .intro"),
        label:get("#login-form label"),email:get("#admin-email"),password:get("#admin-password"),themeButton:get("#admin-theme-toggle"),
        viewport:document.documentElement.clientWidth,scrollWidth:document.documentElement.scrollWidth};
    });
    assert.equal(audit.theme,expected,label+": admin theme switches to "+expected);
    for(const key of ["heading","intro","label","email","password","themeButton"]){
      const item=audit[key];if(item?.contrast!==null)assert.ok(item.contrast>=4.5,label+": admin "+key+" contrast too low: "+JSON.stringify(item));
    }
    assert.ok(audit.scrollWidth<=audit.viewport+1,label+": admin theme switch adds no horizontal overflow: "+JSON.stringify(audit));
    if(expected==="dark"&&(label==="admin-mobile-390"||label==="admin-desktop-1440"))await page.screenshot({path:"artifacts/"+label+"-dark.png",fullPage:false});
    console.log("ADMIN_THEME_AUDIT "+label+" "+expected+" "+JSON.stringify(audit));
  }
  assert.equal(await page.evaluate(()=>localStorage.getItem("race-admin-theme")),"light",label+": admin theme preference persists");
}

async function inspectAdminDashboardTheme(page,label) {
  await page.locator("#admin-theme-toggle").click();
  await page.waitForFunction(()=>document.documentElement.getAttribute("data-admin-theme")==="dark");
  await page.waitForTimeout(250);
  const audit=await page.evaluate(()=>{
    const parse=v=>{const m=String(v||"").match(/[\d.]+/g);return m&&m.length>=3?[+m[0],+m[1],+m[2]]:null;};
    const lum=c=>{const x=c.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*x[0]+.7152*x[1]+.0722*x[2];};
    const ratio=(a,b)=>{const x=lum(a),y=lum(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
    const get=selector=>{const el=document.querySelector(selector);if(!el)return null;const s=getComputedStyle(el),fg=parse(s.color),bg=parse(s.backgroundColor);return{color:s.color,background:s.backgroundColor,contrast:fg&&bg?+ratio(fg,bg).toFixed(2):null};};
    return{body:get("body"),sidebar:get(".admin-sidebar"),sidebarLink:get(".admin-quick-nav a"),metric:get(".stat-card strong"),
      metricCard:get(".stat-card"),tableHeader:get(".admin-content-column th"),tableCell:get(".admin-content-column td"),
      viewport:document.documentElement.clientWidth,scrollWidth:document.documentElement.scrollWidth};
  });
  for(const key of ["sidebarLink","metric","tableHeader","tableCell"]){
    const item=audit[key];if(item?.contrast!==null)assert.ok(item.contrast>=4.5,label+": dashboard "+key+" contrast too low: "+JSON.stringify(audit));
  }
  assert.ok(audit.scrollWidth<=audit.viewport+1,label+": dashboard remains in viewport in dark theme: "+JSON.stringify(audit));
  await page.locator("#admin-theme-toggle").click();
  await page.waitForFunction(()=>document.documentElement.getAttribute("data-admin-theme")==="light");
  await page.waitForTimeout(250);
  console.log("ADMIN_DASHBOARD_THEME_AUDIT "+label+" "+JSON.stringify(audit));
}
async function inspect(label, contextOptions) {
  const context = await browser.newContext({ ...contextOptions, ...(label.startsWith("mobile") ? { reducedMotion: "no-preference" } : {}) });
  const page = await context.newPage();
  // Isolate the UI test from Open-Meteo rate limits while still exercising
  // the real weather and air-quality response handling in site-meta.js.
  await page.route("https://api.open-meteo.com/**", route => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ current: { temperature_2m: 7, weather_code: 0 } })
  }));
  await page.route("https://air-quality-api.open-meteo.com/**", route => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ current: { european_aqi: 24 } })
  }));
  await page.route("https://cuuroeapokapqdxclxku.supabase.co/rest/v1/event_control_settings**", route => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify([{
      event_name: "Virtualna novogodišnja trka",
      event_start_date: "2026-12-15",
      event_end_date: "2027-01-15",
      registration_start_date: "2026-12-01",
      registration_end_date: "2027-01-15",
      min_distance_km: 4,
      maintenance_mode: false,
      maintenance_message: ""
    }])
  }));
  await page.addInitScript(() => {
    window.addEventListener("error", event => {
      const detail = {
        message: event.message || "Script error",
        source: event.filename || "",
        line: event.lineno || 0,
        column: event.colno || 0,
        stack: event.error?.stack || ""
      };
      console.error("SMOKE_WINDOW_ERROR", JSON.stringify(detail));
    }, true);
  });
  page.on("console", message => {
    if (message.type() === "error") {
      const location = message.location();
      failures.push(`${label}: console error: ${message.text()} at ${location.url || "unknown"}:${location.lineNumber || 0}:${location.columnNumber || 0}`);
    }
  });
  page.on("pageerror", error => failures.push(`${label}: JS error: ${error.message}\\n${error.stack || "stack unavailable"}`));
  page.on("response", response => {
    if (response.url().startsWith(base) && response.status() >= 400) {
      failures.push(`${label}: HTTP ${response.status()} ${response.url()}`);
    }
  });
  await page.goto(base, { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.waitForTimeout(1200);
  if (label.startsWith("mobile")) {
    const accessibilityButton = page.locator("#nav-a11y-open");
    assert.equal(await accessibilityButton.isVisible(), true, label + ": accessibility control is available in the header");
    assert.equal(await page.locator(".a11y-widget").count(), 0, label + ": the floating accessibility launcher is removed");
    await accessibilityButton.click();
    await page.waitForFunction(() => document.querySelector("#a11y-panel")?.hidden === false);
    assert.equal(await page.locator("#a11y-panel").getAttribute("role"), "dialog", label + ": accessibility preferences open in a modal dialog");
    assert.equal(await page.locator("#a11y-panel-close").isVisible(), true, label + ": accessibility panel opens from the header control");
    await page.locator("#a11y-panel-close").click();
    await page.waitForFunction(() => document.querySelector("#a11y-panel")?.hidden === true);

    const dragHandle = page.locator("#race-radio-restore");
    assert.equal(await dragHandle.isVisible(), true, label + ": minimized radio restore control is visible and draggable");
    const before = await page.locator("#race-radio").boundingBox();
    await dragHandle.focus();
    await page.keyboard.press("ArrowRight");
    const after = await page.locator("#race-radio").boundingBox();
    assert.ok(after && before && after.x > before.x + 4, label + ": radio player can be repositioned with keyboard controls");
    const savedRadioPosition = await page.evaluate(() => JSON.parse(localStorage.getItem("vnt-radio-position-v1") || "null"));
    assert.ok(savedRadioPosition && Number.isFinite(savedRadioPosition.x) && Number.isFinite(savedRadioPosition.y),
      label + ": radio position is saved for the next visit");
  }
  if (label === "mobile-iphone") {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.evaluate(() => document.documentElement.classList.add("a11y-reduce-motion"));
    const movement = await page.locator(".site-header .santa-walker").evaluate(async node => {
      const sampleRange = () => new Promise(resolve => {
        let min = Infinity, max = -Infinity;
        const started = performance.now();
        const sample = now => {
          const left = node.getBoundingClientRect().left;
          min = Math.min(min, left);
          max = Math.max(max, left);
          if (now - started < 2300) requestAnimationFrame(sample);
          else resolve(max - min);
        };
        requestAnimationFrame(sample);
      });
      const idleRange = await sampleRange();
      window.scrollTo({ top: Math.round(document.documentElement.scrollHeight * .38), behavior: "instant" });
      await new Promise(resolve => setTimeout(resolve, 180));
      const route = [...node.getAnimations()].find(animation => animation.animationName.startsWith("santa-route"));
      if (route) route.currentTime = 1000; // sample the walking phase, not the intentional package pickup pause
      const scrollRange = await sampleRange();
      const style = getComputedStyle(node);
      return { idleRange, scrollRange, animation: style.animationName,
        duration: style.animationDuration, playState: style.animationPlayState };
    });
    assert.ok(movement.animation.startsWith("santa-route") && movement.duration === "11s"
      && movement.playState === "running" && movement.idleRange >= 3 && movement.scrollRange >= 3,
      `mobile-iphone: Santa must move while idle and scrolling, even when reduced motion is enabled: ${JSON.stringify(movement)}`);
    const pickup = await page.evaluate(() => {
      const walker = document.querySelector(".site-header .santa-walker");
      const body = walker?.querySelector(".santa-body");
      const head = walker?.querySelector(".santa-head");
      const carried = walker?.querySelector(".santa-carried-gifts");
      const ground = walker?.querySelector(".santa-ground-gifts");
      const bodyAnimation = body?.getAnimations().find(animation => animation.animationName === "santa-bob");
      const bodyFrames = bodyAnimation?.effect?.getKeyframes() || [];
      const carryFrames = carried?.getAnimations().find(animation => animation.animationName === "santa-carry")?.effect?.getKeyframes() || [];
      const groundFrames = ground?.getAnimations().find(animation => animation.animationName === "santa-ground")?.effect?.getKeyframes() || [];
      return {
        bodyAnimation: bodyAnimation?.animationName || "",
        headAnimations: head ? [...head.getAnimations()].map(animation => animation.animationName) : [],
        hasCrouch: bodyFrames.some(frame => (frame.transform || "").includes("-17deg")),
        picksUpPackages: carryFrames.some(frame => frame.offset > .5 && Number(frame.opacity) > .9 && (frame.transform || "").includes("scale(1)")),
        packagesOnGround: groundFrames.some(frame => frame.offset > .38 && frame.offset < .53 && Number(frame.opacity) > .9),
        packagesDropAndLift: carryFrames.some(frame => (frame.transform || "").includes("translateY(6px)"))
          && groundFrames.some(frame => (frame.transform || "").includes("translateY(1px)"))
      };
    });
    assert.ok(pickup.bodyAnimation === "santa-bob" && pickup.headAnimations.includes("santa-head-tilt")
      && pickup.hasCrouch && pickup.picksUpPackages && pickup.packagesOnGround && pickup.packagesDropAndLift,
      `mobile-iphone: Santa must crouch, set packages down, pick them up and return carrying them: ${JSON.stringify(pickup)}`);
  }
  if (label.startsWith("mobile")) {
    // Load the award images before measuring their visible bounds; they are lazy-loaded below the fold.
    await page.locator("#nagrade").scrollIntoViewIfNeeded();
    await page.locator("#nagrade .finisher-award-media img").evaluateAll(images => images.forEach(image => { image.loading = "eager"; }));
    await page.waitForFunction(() => {
      const images = [...document.querySelectorAll("#nagrade .finisher-award-media img")];
      return images.length === 2 && images.every(image => image.complete && image.naturalWidth > 0 && image.naturalHeight > 0);
    }, undefined, { timeout: 15000 });
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await page.waitForTimeout(150);
    const menuToggle = page.locator(".menu-toggle");
    if (await menuToggle.isVisible() && await menuToggle.getAttribute("aria-expanded") !== "true") await menuToggle.click();
  }
  if (label.startsWith("mobile")) {
    const menuToggle = page.locator(".menu-toggle");
    if (await menuToggle.isVisible() && await menuToggle.getAttribute("aria-expanded") === "true") await menuToggle.click();
  }
  if (label === "desktop" || label === "mobile-390") {
    await page.locator("#tuzla-history-book").scrollIntoViewIfNeeded();
    await page.locator("#tuzla-history-book-open").click();
    await page.waitForFunction(() => !document.querySelector("#tuzla-history-book-opened")?.hidden && document.querySelector("#tuzla-history-book-right .tuzla-history-page-content h3")?.textContent.trim());
    assert.equal(await page.locator("#tuzla-history-book-opened").isVisible(), true, `${label}: the history book opens from its cover`);
    assert.equal(await page.locator("#tuzla-history-book-cover").isHidden(), true, `${label}: the hard cover is hidden while the book is open`);
    const archivalPhoto = page.locator("#tuzla-history-book .tuzla-history-page-photo img").first();
    const archivalPhotoSource = page.locator("#tuzla-history-book .tuzla-history-page-photo a").first();
    const openingTextSource = page.locator("#tuzla-history-book .tuzla-history-page-source a").first();
    assert.ok((await archivalPhoto.getAttribute("src"))?.endsWith("_002-nasl-300x240.jpg"), `${label}: opening chapter uses the verified Soni Square archive image`);
    assert.equal(await archivalPhotoSource.getAttribute("href"), "https://untz.ba/en/dariah-tuzla/historical-photographs-of-tuzla/", `${label}: archival photo has its University of Tuzla source`);
    assert.equal(await openingTextSource.getAttribute("href"), "https://grad.tuzla.ba/tuzla/historija-tuzle/", `${label}: historical text cites the City of Tuzla source`);
    const firstBookTitle = await page.locator("#tuzla-history-book-right .tuzla-history-page-content h3").textContent();
    assert.ok(firstBookTitle?.trim(), `${label}: the opening page contains the first historical chapter`);
    if (label === "mobile-390") {
      await page.locator("#tuzla-history-book-pages").evaluate((el) => { const start=new Event("touchstart",{bubbles:true}); Object.defineProperty(start,"changedTouches",{value:[{clientX:280,clientY:250}]}); el.dispatchEvent(start); const end=new Event("touchend",{bubbles:true}); Object.defineProperty(end,"changedTouches",{value:[{clientX:90,clientY:252}]}); el.dispatchEvent(end); });
    } else {
      await page.locator("#tuzla-history-book-next").click();
    }
    await page.waitForTimeout(650);
    assert.notEqual((await page.locator("#tuzla-history-book-right .tuzla-history-page-content h3").textContent())?.trim(), firstBookTitle?.trim(), `${label}: the book advances to the next chapter by ${label.startsWith("mobile")?"swiping":"the next-page control"}`);
    await page.locator("#tuzla-history-book-sound").click();
    assert.equal(await page.locator("#tuzla-history-book-sound").getAttribute("aria-pressed"), "false", `${label}: paper sound effects can be disabled`);
    await page.locator("#tuzla-history-book-close").click();
    assert.equal(await page.locator("#tuzla-history-book-cover").isVisible(), true, `${label}: the book returns to its closed cover`);
    console.log(`PASS: ${label} Tuzla history book opens, turns pages, sound toggles and closes.`);
  }

  // Force lazy participant forms to initialize before checking their state.
  for (const [section, formSelector] of [
    ["#registracijski-obrazac", "#registration-form"],
    ["#dostava-aktivnosti", "#activity-submit-form"]
  ]) {
    if (await page.locator(section).count()) {
      await page.locator(section).scrollIntoViewIfNeeded();
      try {
        await page.waitForFunction((selector) => {
          const form = document.querySelector(selector);
          return !!form && form.dataset.eventSettingsLoaded === "true";
        }, formSelector, { timeout: 15000 });
      } catch (error) {
        const diagnostic = await page.evaluate((selector) => {
          const form = document.querySelector(selector);
          return {
            selector,
            present: !!form,
            eventSettingsLoaded: form?.dataset.eventSettingsLoaded || "not-set",
            registrationOpen: form?.dataset.registrationOpen || null,
            activityWindowOpen: form?.dataset.activityWindowOpen || null,
            relatedModules: performance.getEntriesByType("resource")
              .map(entry => entry.name)
              .filter(name => /registration\.js|activity-submit\.js|event-config\.js/.test(name))
          };
        }, formSelector);
        throw new Error(`Participant form initialization failed: ${JSON.stringify(diagnostic)}; ${error.message}`);
      }
    }
  }
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await page.waitForTimeout(100);
  await inspectPublicThemeSwitching(page,label);
  if(windowWidthForLabel(label)>0&&windowWidthForLabel(label)<=760){
    const menuToggle=page.locator(".menu-toggle");
    if(await menuToggle.isVisible()&&await menuToggle.getAttribute("aria-expanded")!=="true")await menuToggle.click();
    await page.locator("#glavna-navigacija .nav-admin").waitFor({state:"visible",timeout:5000});
  }

  // Exercise the local proof preview without sending anything to Supabase.
  const activityFieldset = page.locator("#activity-submit-form fieldset");
  const proofInput = page.locator('#activity-submit-form input[name="proof"]');
  if (await proofInput.count()) {
    const wasDisabled = await activityFieldset.isDisabled();
    await page.locator("#activity-submit-form").scrollIntoViewIfNeeded();
    await activityFieldset.evaluate((node) => { node.disabled = false; });
    const tinyPng = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADUlEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC", "base64");
    await proofInput.setInputFiles({ name:"smoke-proof.png", mimeType:"image/png", buffer:tinyPng });
    await page.waitForFunction(() => {
      const review = document.querySelector("#activity-evidence-review");
      const image = document.querySelector("#activity-evidence-preview-content img");
      return !!review && !review.hidden && !!image && image.src.startsWith("blob:");
    }, undefined, { timeout:5000 });
    assert.equal(await page.locator("#activity-evidence-review .activity-evidence-check").count(), 3, label + ": evidence review checklist has date, activity type and distance");
    for (const selector of ["#activity-evidence-check-date","#activity-evidence-check-type","#activity-evidence-check-distance"]) {
      await page.locator(selector).check();
    }
    await page.waitForFunction(() => document.querySelector("#activity-evidence-review")?.dataset.checksComplete === "true");
    const evidenceReviewLayout = await page.locator("#activity-evidence-review").evaluate((node) => {
      const rect = (element) => { const r=element.getBoundingClientRect(); return {left:r.left,right:r.right,width:r.width}; };
      return {
        root:rect(node),
        preview:rect(node.querySelector(".activity-evidence-preview")),
        details:rect(node.querySelector(".activity-evidence-review__details")),
        scrollWidth:node.scrollWidth,
        clientWidth:node.clientWidth,
        progress:node.querySelector("#activity-evidence-review-count")?.textContent
      };
    });
    assert.ok(evidenceReviewLayout.root.width>0&&evidenceReviewLayout.root.left>=-1&&evidenceReviewLayout.root.right<=window.innerWidth+1, label + ": evidence review remains inside the viewport: " + JSON.stringify(evidenceReviewLayout));
    assert.ok(evidenceReviewLayout.scrollWidth<=evidenceReviewLayout.clientWidth+2, label + ": evidence review has no internal horizontal overflow: " + JSON.stringify(evidenceReviewLayout));
    assert.equal(evidenceReviewLayout.progress,"3/3", label + ": completing all three checks updates the progress indicator");
    await page.locator("#activity-evidence-remove").click();
    assert.equal(await page.locator("#activity-evidence-review").isHidden(),true, label + ": removing the file clears the local review");
    await activityFieldset.evaluate((node, disabled) => { node.disabled = disabled; }, wasDisabled);
  }
  await page.evaluate(() => window.scrollTo({ top:0, behavior:"instant" }));

  const metrics = await page.evaluate(() => ({
    width: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth,
    title: document.title,
    challengeDistance: (() => {
      const panel = document.querySelector("#pocetak .challenge-distance-panel");
      const copy = panel?.querySelector(".challenge-distance-copy");
      const label = copy?.querySelector(":scope > span");
      const value = copy?.querySelector(":scope > strong");
      const panelRect = panel?.getBoundingClientRect();
      const labelRect = label?.getBoundingClientRect();
      const valueRect = value?.getBoundingClientRect();
      return {
        hasDescription: !!panel?.querySelector(":scope > p"),
        labelText: label?.textContent.trim() || "",
        accessibleLabel: copy?.getAttribute("aria-label") || "",
        value: value?.textContent.trim() || "",
        valueTarget: value?.querySelector(".challenge-count")?.dataset.countTarget || "",
        labelCenterDelta: panelRect && labelRect ? Math.abs((panelRect.left + panelRect.right) / 2 - (labelRect.left + labelRect.right) / 2) : null,
        valueCenterDelta: panelRect && valueRect ? Math.abs((panelRect.left + panelRect.right) / 2 - (valueRect.left + valueRect.right) / 2) : null
      };
    })(),
    participantStatusHelperBoxes: (() => {
      const intro = document.querySelector("#provjera-statusa > .registration-card-heading > p");
      const safety = document.querySelector("#provjera-statusa > #participant-status-message");
      const inspect = node => {
        if (!node) return null;
        const style = getComputedStyle(node);
        return {
          text: node.textContent.trim(),
          backgroundColor: style.backgroundColor,
          backgroundImage: style.backgroundImage,
          borderWidths: [style.borderTopWidth, style.borderRightWidth, style.borderBottomWidth, style.borderLeftWidth],
          padding: [style.paddingTop, style.paddingRight, style.paddingBottom, style.paddingLeft],
          boxShadow: style.boxShadow
        };
      };
      return { intro: inspect(intro), safety: inspect(safety) };
    })(),
    desktopNavigationDetails: (() => {
      if (window.innerWidth <= 760) return { mobile: true };
      const nav = document.querySelector("#glavna-navigacija");
      const header = document.querySelector(".site-header");
      const groups = [...document.querySelectorAll("#glavna-navigacija > .nav-mobile-group:not(.nav-group-support)")];
      const rect = node => { const r=node.getBoundingClientRect(); const s=getComputedStyle(node); return {display:s.display,left:Math.round(r.left),right:Math.round(r.right),top:Math.round(r.top),bottom:Math.round(r.bottom),width:Math.round(r.width),gridColumn:s.gridColumn}; };
      return { viewport:window.innerWidth, nav:nav?{...rect(nav),clientWidth:nav.clientWidth,scrollWidth:nav.scrollWidth}:null, header:header?{...rect(header),clientWidth:header.clientWidth,scrollWidth:header.scrollWidth}:null, groups:groups.map(rect) };
    })(),
    desktopNavigationHealthy: (() => {
      if (window.innerWidth <= 760) return true;
      const nav = document.querySelector("#glavna-navigacija");
      const header = document.querySelector(".site-header");
      const groups = [...document.querySelectorAll("#glavna-navigacija > .nav-mobile-group:not(.nav-group-support)")];
      if (!nav || !header || groups.length !== 3) return false;
      const navRect = nav.getBoundingClientRect();
      const headerRect = header.getBoundingClientRect();
      const rects = groups.map(group => group.getBoundingClientRect());
      // The first group intentionally uses the header's left gutter; test the real clipping boundary, not the nav box.
      const visible = rects.every(rect => rect.width > 0 && rect.left >= headerRect.left - 1 && rect.right <= headerRect.right + 1);
      const nonOverlapping = rects.every((rect, index) => rects.slice(index + 1).every(other =>
        rect.right <= other.left + 1 || other.right <= rect.left + 1 || rect.bottom <= other.top + 1 || other.bottom <= rect.top + 1
      ));
      return getComputedStyle(nav).display === "flex"
        && groups.every(group => getComputedStyle(group).display === "flex")
        && nav.scrollWidth <= nav.clientWidth + 1
        && header.scrollWidth <= header.clientWidth + 1
        && visible && nonOverlapping;
    })(),
    missingAnchors: [...document.querySelectorAll('a[href^="#"]')]
      .map(a => a.getAttribute("href").slice(1))
      .filter(id => id && !document.getElementById(id)),
    duplicateIds: [...document.querySelectorAll("[id]")].map(n => n.id)
      .filter((id, i, all) => all.indexOf(id) !== i),
    registrationDisabled: !!document.querySelector("#registration-form fieldset:disabled"),
    floatingProgressWidgetRemoved: !document.querySelector("#my-progress-widget"),
    participantProgressSectionPresent: !!document.querySelector("#provjera-statusa #participant-status-form"),
    registrationSettingsLoaded: document.querySelector("#registration-form")?.dataset.eventSettingsLoaded === "true",
    registrationOpen: document.querySelector("#registration-form")?.dataset.registrationOpen === "true",
    activitySettingsLoaded: document.querySelector("#activity-submit-form")?.dataset.eventSettingsLoaded === "true",
    activityWindowOpen: document.querySelector("#activity-submit-form")?.dataset.activityWindowOpen === "true",
    contactFormPresent: !!document.querySelector("#contact-form"),
    contactFormEndpoint: document.querySelector("#contact-form")?.dataset.endpoint || "",
    globalSnowLayer: (() => { const node = document.querySelector("body > .snow-layer"); return !!node && getComputedStyle(node).position === "fixed"; })(),
    ageFieldPresent: !!document.querySelector('#registration-form input[name="age"][type="number"]'),
    clubFieldPresent: !!document.querySelector('#registration-form input[name="club_name"]'),
    activityDisabled: !!document.querySelector("#activity-submit-form fieldset:disabled"),
    minorOptionPresent: !!document.querySelector('input[name="is_minor"]'),
    ogImage: (() => { const value = document.querySelector('meta[property="og:image"]')?.content || ""; try { return new URL(value, location.href).pathname; } catch { return value; } })(),
    viewport: document.querySelector('meta[name="viewport"]')?.content || "",
    aggregateStatsHidden: (() => { const nodes=[document.querySelector("#rezultati .event-results-grid"),document.querySelector("#rezultati .club-statistics"),document.querySelector("#rezultati .event-results-note")]; return nodes.every(node=>!!node&&node.hidden&&getComputedStyle(node).display==="none"); })(),
    leaderboardPresent: !!document.querySelector("#poredak .leaderboard-table"),
    leaderboardColumns: document.querySelectorAll("#poredak .leaderboard-table thead th").length,
    leaderboardSortButtonsPresent: (() => { const group=document.querySelector("#poredak .leaderboard-sort-switch"); const buttons=[...(group?.querySelectorAll("[data-leaderboard-sort]")||[])]; return !!group&&group.getAttribute("role")==="group"&&buttons.length===2&&buttons.every(button=>button.tagName==="BUTTON"&&button.hasAttribute("aria-pressed"))&&!document.querySelector("#leaderboard-sort"); })(),
    leaderboardCentered: (() => { const el=document.querySelector("#poredak"); if(!el)return false; const r=el.getBoundingClientRect(); return r.width>0&&Math.abs((r.left+r.right)/2-window.innerWidth/2)<=6&&r.left>=-1&&r.right<=window.innerWidth+1; })(),
    leaderboardContentCentered: (() => { const el=document.querySelector("#poredak .leaderboard-heading"); if(!el)return false; const r=el.getBoundingClientRect(); const h=el.querySelector("h3")?.getBoundingClientRect(); const c=el.querySelector(".leaderboard-controls")?.getBoundingClientRect(); return !!h&&!!c&&Math.abs((r.left+r.right)/2-(h.left+h.right)/2)<=6&&Math.abs((r.left+r.right)/2-(c.left+c.right)/2)<=8; })(),
    finisherWallCentered: (() => { const el=document.querySelector("#zid-finishera"); if(!el)return false; const r=el.getBoundingClientRect(); return r.width>0&&Math.abs((r.left+r.right)/2-window.innerWidth/2)<=6&&r.left>=-1&&r.right<=window.innerWidth+1; })(),
    finisherWallGap: (() => { if(window.innerWidth<=760)return 0;const previous=document.querySelector("#rezultati"),wall=document.querySelector("#zid-finishera");if(!previous||!wall)return 9999;return Math.round(wall.getBoundingClientRect().top-previous.getBoundingClientRect().bottom); })(),
    accessibilityDesktopDetails: (() => { if(window.innerWidth<=760)return null;const button=document.querySelector(".site-header #nav-a11y-open-desktop"),icon=button?.querySelector(".nav-tool-icon"),svg=icon?.querySelector("svg");if(!button||!icon||!svg)return {missing:true};const b=getComputedStyle(button),i=getComputedStyle(icon),r=button.getBoundingClientRect(),ir=icon.getBoundingClientRect();return {display:b.display,width:r.width,height:r.height,radius:b.borderRadius,background:b.backgroundImage,border:b.borderColor,iconWidth:ir.width,iconHeight:ir.height,iconStroke:getComputedStyle(svg).stroke,legacyWidgetPresent:!!document.querySelector(".a11y-widget"),viewport:window.innerWidth}; })(),
    accessibilityDesktopIconOnly: (() => { if(window.innerWidth<=760)return true;const button=document.querySelector(".site-header #nav-a11y-open-desktop"),icon=button?.querySelector(".nav-tool-icon"),svg=icon?.querySelector("svg");if(!button||!icon||!svg||document.querySelector(".a11y-widget"))return false;const b=getComputedStyle(button),r=button.getBoundingClientRect(),ir=icon.getBoundingClientRect();return b.display!=="none"&&r.width>=33&&r.height>=33&&b.borderRadius==="10px"&&ir.width>=17&&ir.height>=17&&getComputedStyle(svg).stroke!=="none"; })(),
    accessibilityMobileHeader: (() => { if(window.innerWidth>760)return true;const button=document.querySelector(".site-header #nav-a11y-open"),instagram=document.querySelector(".site-header .mobile-header-instagram"),header=document.querySelector(".site-header");if(!button||!instagram||!header||document.querySelector(".a11y-widget"))return false;const r=button.getBoundingClientRect(),h=header.getBoundingClientRect(),s=getComputedStyle(button);return button.previousElementSibling===instagram&&s.backgroundImage.includes("linear-gradient")&&s.borderRadius==="50%"&&r.width>=31&&r.height>=31&&r.top>=h.top-1&&r.bottom<=h.bottom+1&&r.left>=0&&r.right<=window.innerWidth; })(),
    medalCheckPresent: !!document.querySelector("#rezultati .medal-action-card a[href='./medal.html']"),
    medalCheckBeforeLeaderboard: (() => { const c=document.querySelector("#rezultati .medal-action-card"); const l=document.querySelector("#poredak"); return !!c&&!!l&&!!(c.compareDocumentPosition(l)&Node.DOCUMENT_POSITION_FOLLOWING); })(),
    medalCheckCentered: (() => { const el=document.querySelector("#rezultati .medal-action-card"); if(!el)return false; const r=el.getBoundingClientRect(); return r.width>0&&Math.abs((r.left+r.right)/2-window.innerWidth/2)<=6&&r.left>=-1&&r.right<=window.innerWidth+1; })(),
    volunteerSectionPresent: !!document.querySelector("#volonteri.community-volunteer-section"),
    volunteerSectionCentered: (() => { const el=document.querySelector("#volonteri"); if(!el)return false; const r=el.getBoundingClientRect(); return r.width>0&&Math.abs((r.left+r.right)/2-window.innerWidth/2)<=6&&r.left>=-1&&r.right<=window.innerWidth+1; })(),
    volunteerCopyPresent: !!document.querySelector("#volonteri .community-volunteer-copy"),
    volunteerFormPresent: !!document.querySelector("#volunteer-application-form"),
    volunteerFormCentered: (() => { const el=document.querySelector("#volunteer-application-form"); const section=document.querySelector("#volonteri"); if(!el||!section)return false; const r=el.getBoundingClientRect(),s=section.getBoundingClientRect(); return r.width>0&&r.left>=s.left-1&&r.right<=s.right+1; })(),
    volunteerRequiredFields: (() => { const form=document.querySelector("#volunteer-application-form"); return !!form&&["full_name","email","city","role_interest","consent"].every(name=>!!form.querySelector('[name="'+name+'"][required]')); })(),
    volunteerPrivacyLink: !!document.querySelector("#volunteer-application-form .volunteer-consent a[href='#privatnost']"),
    volunteerProcessSteps: document.querySelectorAll("#volonteri .volunteer-process-list > li").length,
    communityLayoutCssLinked: !!document.querySelector('link[href*="community-layout.css"]'),
    supportDatesCssLinked: !!document.querySelector('link[href*="support-dates.css"]'),
    issueReportPresent: !!document.querySelector("#prijavi-problem.issue-report-section"),
    issueReportCentered: (() => { const el=document.querySelector("#prijavi-problem"); if(!el)return false; const r=el.getBoundingClientRect(); return r.width>0&&Math.abs((r.left+r.right)/2-window.innerWidth/2)<=6&&r.left>=-1&&r.right<=window.innerWidth+1; })(),
    issueReportColumnCount: (() => { const el=document.querySelector("#prijavi-problem"); return el?getComputedStyle(el).gridTemplateColumns.split(/\s+/).length:0; })(),
    issueReportCardFits: (() => { const section=document.querySelector("#prijavi-problem"),card=section?.querySelector(".issue-report-card"),copy=section?.querySelector(".issue-report-copy"); if(!section||!card||!copy)return false; const s=section.getBoundingClientRect(),f=card.getBoundingClientRect(),c=copy.getBoundingClientRect(); return f.width>0&&f.left>=s.left-1&&f.right<=s.right+1&&c.left>=s.left-1&&c.right<=s.right+1; })(),
    issueReportControlsFit: (() => { const form=document.querySelector("#issue-report-form"),card=document.querySelector("#prijavi-problem .issue-report-card"); if(!form||!card)return false; const cr=card.getBoundingClientRect(); return [...form.querySelectorAll("input:not([type=hidden]):not(.contact-honey),select,textarea")].filter(el=>el.getClientRects().length).every(el=>{const r=el.getBoundingClientRect();return r.width>0&&r.left>=cr.left-1&&r.right<=cr.right+1&&el.scrollWidth<=el.clientWidth+2;}); })(),
    issueReportRequiredFields: (() => { const form=document.querySelector("#issue-report-form"); return !!form&&["name","email","problem_type","subject","message","privacy_consent"].every(name=>!!form.querySelector('[name="'+name+'"][required]')); })(),
     issueReportCopyCentered: (() => { const el=document.querySelector("#prijavi-problem .issue-report-copy"),h=el?.querySelector("h2"),p=el?.querySelector(":scope > p"); return !!el&&getComputedStyle(el).textAlign==="center"&&!!h&&getComputedStyle(h).textAlign==="center"&&!!p&&getComputedStyle(p).textAlign==="center"; })(),
     issueReportFormHeadingCentered: (() => { const el=document.querySelector("#prijavi-problem .issue-report-card > .contact-form-top"); return !!el&&getComputedStyle(el).textAlign==="center"&&getComputedStyle(el).justifyContent==="center"; })(),
     quickGuideCentered: (() => { const el=document.querySelector("#provjera-statusa .status-legend-heading"),k=el?.querySelector(".section-kicker"),h=el?.querySelector("h3"),p=el?.querySelector("p"); return !!el&&!!k&&!!h&&!!p&&getComputedStyle(el).textAlign==="center"&&getComputedStyle(h).textAlign==="center"&&getComputedStyle(p).textAlign==="center"; })(),
     extendedCountdownTopGap: (() => { const banner=document.querySelector(".registration-open-banner"),countdown=document.querySelector(".extended-countdown-section"); if(!banner||!countdown)return 0; return Math.round(countdown.getBoundingClientRect().top-banner.getBoundingClientRect().bottom); })(),
     extendedCountdownRemainingFontSize: (() => { const el=document.querySelector(".extended-countdown-remaining"); return el?parseFloat(getComputedStyle(el).fontSize):0; })(),
     tuzlaBookPresent: !!document.querySelector("#tuzla-history-book.tuzla-history-book-section"),
     tuzlaBookBeforeVideo: (() => { const video=document.querySelector("#tuzla-video"),book=document.querySelector("#tuzla-history-book"); return !!video&&!!book&&!!(book.compareDocumentPosition(video)&Node.DOCUMENT_POSITION_FOLLOWING); })(),
     tuzlaBookCssLinked: !!document.querySelector('link[href*="tuzla-reading-book.css"]'),
     tuzlaBookScriptLinked: !!document.querySelector('script[src*="tuzla-history-book.js"]'),
     tuzlaBookCoverPresent: !!document.querySelector("#tuzla-history-book-cover img"),
     tuzlaBookControlsPresent: ["#tuzla-history-book-open","#tuzla-history-book-previous","#tuzla-history-book-next","#tuzla-history-book-sound","#tuzla-history-book-close"].every(selector=>!!document.querySelector(selector)),
     videoManualStartPresent: (() => { const wrap=document.querySelector("#tuzla-video-frame-wrap"),button=document.querySelector("#tuzla-video-load"); return !!wrap&&!!button&&!document.querySelector("#tuzla-video-frame"); })(),
     videoStartButtonCentered: (() => { const wrap=document.querySelector("#tuzla-video-frame-wrap"),button=document.querySelector("#tuzla-video-load"); if(!wrap||!button)return false; const w=wrap.getBoundingClientRect(),b=button.getBoundingClientRect(),s=getComputedStyle(button); return Math.abs((w.left+w.right-b.left-b.right)/2)<=2&&Math.abs((w.top+w.bottom-b.top-b.bottom)/2)<=2&&s.alignItems==="center"&&s.justifyContent==="center"; })(),
     postcardIntroRemoved: !document.querySelector("#tuzla-postcards .tuzla-postcards-intro p"),
      tuzlaStoryParagraphRemoved: !document.querySelector("#tuzla-history-book .tuzla-history-book-intro p"),
      countdownCarouselSlides: document.querySelectorAll("#novagodina [data-countdown-slide].new-year-countdown__panel").length,
      countdownCarouselControls: !!document.querySelector("#novagodina [data-countdown-prev]")&&!!document.querySelector("#novagodina [data-countdown-next]"),
      countdownCarouselScriptLinked: !!document.querySelector('script[src*="new-year-countdown.js?v=20261209-02"]')&&!document.querySelector('script[src*="holiday-countdown.js"]'),
      countdownPanelsShareBaseStyle: (() => { const panels=[...document.querySelectorAll("#novagodina [data-countdown-slide]")]; if(panels.length!==3)return false; const styles=panels.map(panel=>getComputedStyle(panel)); return styles.every(s=>s.borderRadius===styles[0].borderRadius&&s.minHeight===styles[0].minHeight&&s.padding===styles[0].padding); })(),
      countdownPanelsHaveDifferentBackgrounds: (() => { const panels=[...document.querySelectorAll("#novagodina [data-countdown-slide]")]; return panels.length===3&&new Set(panels.map(panel=>getComputedStyle(panel).backgroundImage)).size===3; })(),
     postcardDesktopHeightsEqual: (() => { if(window.innerWidth<=760)return true; const cards=[...document.querySelectorAll("#tuzla-postcards .tuzla-postcard-inner")]; if(cards.length!==10)return false; const heights=cards.map(card=>card.getBoundingClientRect().height); return Math.max(...heights)-Math.min(...heights)<=1; })(),
     newYearTitleSpacing: (() => { const title=document.querySelector("#new-year-title"); return !!title&&title.textContent.replace(/\s+/g," ").trim()==="Odbrojavamo do ponoći."; })(),
     footerUpdatedPresent: !!document.querySelector(".footer-updated-meta #footer-updated-date")&&!document.querySelector("#footer-version-value"),
    dateSectionPresent: !!document.querySelector("#rokovi.dates-section"),
    dateSectionCentered: (() => { const el=document.querySelector("#rokovi"); if(!el)return false; const r=el.getBoundingClientRect(); return r.width>0&&Math.abs((r.left+r.right)/2-window.innerWidth/2)<=6&&r.left>=-1&&r.right<=window.innerWidth+1; })(),
    dateSectionColumnCount: (() => { const el=document.querySelector("#rokovi"); return el?getComputedStyle(el).gridTemplateColumns.split(/\s+/).length:0; })(),
    dateRowCount: document.querySelectorAll("#rokovi .date-timeline > .date-row").length,
    dateMarkersAligned: (() => { const rows=[...document.querySelectorAll("#rokovi .date-timeline > .date-row")]; const markers=rows.map(row=>({row:row.getBoundingClientRect(),marker:row.querySelector(":scope > .date-marker")?.getBoundingClientRect(),style:getComputedStyle(row.querySelector(":scope > .date-marker"))})); if(rows.length!==4||markers.some(x=>!x.marker||x.style.position!=="static"))return false; return markers.every(x=>x.marker.left>=x.row.left-1&&x.marker.right<=x.row.right+1&&x.marker.width>=29&&x.marker.width<=39)&&Math.max(...markers.map(x=>x.marker.left))-Math.min(...markers.map(x=>x.marker.left))<=2; })(),
    dateContentFits: (() => { const rows=[...document.querySelectorAll("#rokovi .date-timeline > .date-row")]; return rows.length===4&&rows.every(row=>{const rr=row.getBoundingClientRect(),h=row.querySelector("h3"),p=row.querySelector("p"),cr=row.querySelector(":scope > div:last-child")?.getBoundingClientRect(); return rr.width>0&&rr.left>=-1&&rr.right<=window.innerWidth+1&&!!cr&&cr.left>=rr.left&&cr.right<=rr.right+1&&(!h||h.scrollWidth<=h.clientWidth+2)&&(!p||p.scrollWidth<=p.clientWidth+2);}); })(),
    dateRowsDoNotOverlap: (() => { const rs=[...document.querySelectorAll("#rokovi .date-timeline > .date-row")].map(el=>el.getBoundingClientRect()); return rs.length===4&&rs.every((r,i)=>i===0||r.top>=rs[i-1].bottom-1); })(),
    mobileHeaderSticky: (() => { const header=document.querySelector(".site-header"); return !!header && (window.innerWidth>760 || getComputedStyle(header).position==="sticky"); })(),
    mobileHeaderSocialVisibility: (() => { const nav=document.querySelector(".site-header .mobile-header-social"),links=[...(nav?.querySelectorAll("a")||[])]; if(!nav||links.length!==2)return false; const visible=getComputedStyle(nav).display!=="none"&&links.every(a=>{const r=a.getBoundingClientRect();return r.width>=31&&r.height>=31&&r.left>=-1&&r.right<=window.innerWidth+1;}); return window.innerWidth>760 ? getComputedStyle(nav).display==="none" : visible; })(),
    mobileHeaderSocialBackground: (() => { if(window.innerWidth>760)return true; const links=[...document.querySelectorAll(".site-header .mobile-header-social a")]; return links.length===2&&links.every(a=>{const style=getComputedStyle(a),r=a.getBoundingClientRect();return style.backgroundColor!=="rgba(0, 0, 0, 0)"&&r.width>=31&&r.height>=31&&!!a.querySelector("svg");}); })(),
    worldMapPresent: !!document.querySelector("#participant-world-map"),
    finisherWallPresent: !!document.querySelector("#finisher-wall"),
    eventCalendarPresent: !!document.querySelector("#event-calendar-grid"),
    finalReportHidden: document.querySelector("#final-event-report")?.hidden === true,
    eventStatus: document.querySelector("#event-status")?.dataset.status || "",
    eventCountdownPresent: !!document.querySelector("#event-countdown strong")?.textContent.trim(),
    challengeDesktopLayout: (() => { const card = document.querySelector(".challenge-info-card"); return !card || window.innerWidth < 1100 || getComputedStyle(card).display === "grid"; })(),
    clockDateInline: (() => { if (window.innerWidth <= 760) return getComputedStyle(document.querySelector(".site-meta-bar")).display === "none"; const time = document.querySelector("#tuzla-clock > time:first-child")?.getBoundingClientRect(); const date = document.querySelector("#tuzla-date")?.getBoundingClientRect(); return !!time && !!date && Math.abs((time.top + time.bottom) / 2 - (date.top + date.bottom) / 2) <= 4; })(),
    metadataAligned: (() => {
      if (window.innerWidth <= 760) return getComputedStyle(document.querySelector(".site-meta-bar")).display === "none";
      const ids = ["tuzla-clock","tuzla-weather","event-countdown","event-status"];
      const nodes = ids.map(id => document.getElementById(id));
      const rects = nodes.map(node => node?.getBoundingClientRect());
      if (rects.some(r => !r || !r.width || !r.height)) return false;
      const centerY = r => r.top + r.height / 2;
      if (window.innerWidth <= 760) {
        const withinViewport = rects.every(r => r.left >= -1 && r.right <= window.innerWidth + 1);
        const statusCenter = rects[3].left + rects[3].width / 2;
        return withinViewport
          && Math.abs(centerY(rects[1]) - centerY(rects[2])) <= 5
          && Math.abs(statusCenter - window.innerWidth / 2) <= 5
          && rects[0].top < rects[1].top
          && rects[3].top > rects[2].top;
      }
      const centers = rects.map(centerY);
      return Math.max(...centers) - Math.min(...centers) <= 4;
    })(),
    compactMobileDate: (() => { return window.innerWidth > 760 || getComputedStyle(document.querySelector(".site-meta-bar")).display === "none"; })(),
    mobileButtonIconsHidden: (() => { if (window.innerWidth > 760) return true; const selectors = [".button-register-open", ".button-glass", ".registration-submit", ".contact-submit", ".challenge-card-switch", "#snow-toggle", "#sky-toggle", "#music-toggle", "#theme-toggle"]; return selectors.every(selector => { const el = document.querySelector(selector); return !el || Array.from(el.querySelectorAll('[aria-hidden="true"]')).every(icon => getComputedStyle(icon).display === "none"); }); })(),
    mobileAdminButtonFullWidth: (() => { if (window.innerWidth > 760) return true; const el = document.querySelector("#glavna-navigacija .nav-admin"); const menu = document.querySelector("#glavna-navigacija"); if (!el || !menu) return {ok:false,reason:"missing admin link or menu"}; const r = el.getBoundingClientRect(); const nav = menu.getBoundingClientRect(); const style = getComputedStyle(el); const menuStyle = getComputedStyle(menu); const expectedWidth = menu.clientWidth - parseFloat(menuStyle.paddingLeft) - parseFloat(menuStyle.paddingRight); return {ok:r.width > 0 && Math.abs(r.width - expectedWidth) <= 3 && r.height >= 44 && style.backgroundImage !== "none",link:{width:r.width,height:r.height,left:r.left,right:r.right},menu:{width:nav.width,clientWidth:menu.clientWidth,contentWidth:expectedWidth,paddingLeft:menuStyle.paddingLeft,paddingRight:menuStyle.paddingRight,scrollWidth:menu.scrollWidth},style:{display:style.display,width:style.width,background:style.backgroundColor,backgroundImage:style.backgroundImage,position:style.position},parent:el.parentElement?.className}; })(),
    mobileStepNumbersAtTopRight: (() => { if (window.innerWidth > 760) return true; return [...document.querySelectorAll(".steps-grid-six .step-card")].every(card => { const n = card.querySelector(".step-number"); if (!n) return false; const c = card.getBoundingClientRect(), r = n.getBoundingClientRect(); return r.top >= c.top && r.right <= c.right + 1 && r.right > c.left + c.width * .65; }); })(),
    mobileButtonTextIssues: (() => {
      if (window.innerWidth > 760) return [];
      const selectors = [".button-register-open", ".button-glass", ".registration-submit", ".contact-submit", ".challenge-card-switch", "#snow-toggle", "#sky-toggle", "#music-toggle", "#theme-toggle"];
      return selectors.flatMap(selector => {
        const el = document.querySelector(selector);
        if (!el) return [];
        const visibleText = (el.innerText || "").trim();
        const accessibleName = (el.getAttribute("aria-label") || "").trim();
        return visibleText || accessibleName ? [] : [{
          selector,
          tag: el.tagName,
          className: typeof el.className === "string" ? el.className : "",
          display: getComputedStyle(el).display,
          visibility: getComputedStyle(el).visibility,
          hidden: el.hidden,
          textContent: (el.textContent || "").trim().slice(0, 120)
        }];
      });
    })(),
    mobileRegistrationCentered: (() => { if (window.innerWidth > 760) return true; const button = document.querySelector(".hero-actions .button-register-open"); const r = button?.getBoundingClientRect(); return !!r && Math.abs((r.left + r.right) / 2 - window.innerWidth / 2) <= 5 && getComputedStyle(button).textAlign === "center"; })(),
    contactSocialButtonsRemoved: !document.querySelector("#kontakt .contact-mobile-social, #kontakt .contact-social-link, #kontakt .contact-social-links"),
    winterDividersHidden: (() => { const dividers = [...document.querySelectorAll(".winter-section-end")]; return dividers.length === 0 || dividers.every(el => getComputedStyle(el).display === "none"); })(),
    contactSnowflakeRemoved: (() => { const contact = document.querySelector("#kontakt"); if (!contact) return false; const after = getComputedStyle(contact, "::after"); return after.display === "none" && after.content === "none"; })(),
    interfaceFinishCssLinked: !!document.querySelector('link[href*="interface-finish.css"]'),
    mobileLeaderboardTableLayout: (() => { if(window.innerWidth>760)return true; const table=document.querySelector("#poredak .leaderboard-table"),body=table?.querySelector("tbody"),row=body?.querySelector("tr"),wrap=table?.closest(".leaderboard-table-wrap"); return !!table&&!!body&&!!wrap&&getComputedStyle(table).display==="table"&&getComputedStyle(body).display==="table-row-group"&&(!row||getComputedStyle(row).display==="table-row")&&["auto","scroll"].includes(getComputedStyle(wrap).overflowX)&&table.scrollWidth>=wrap.clientWidth; })(),
    mobileAwardCardsDetails: (() => { if(window.innerWidth>760)return []; return [...document.querySelectorAll("#nagrade .finisher-award-card")].map(card=>{const r=card.getBoundingClientRect(),img=card.querySelector("img"),ir=img?.getBoundingClientRect();return{card:{left:Math.round(r.left),right:Math.round(r.right),width:Math.round(r.width)},image:ir?{left:Math.round(ir.left),right:Math.round(ir.right),width:Math.round(ir.width)}:null,imageLoaded:!!img&&img.complete&&img.naturalWidth>0,overflow:card.scrollWidth>card.clientWidth};}); })(),
    mobileAwardCardsFit: (() => { if(window.innerWidth>760)return true; const cards=[...document.querySelectorAll("#nagrade .finisher-award-card")]; if(cards.length!==2)return false; return cards.every(card=>{const cr=card.getBoundingClientRect(),img=card.querySelector("img");if(cr.left< -1||cr.right>window.innerWidth+1||!img||card.scrollWidth>card.clientWidth)return false;const ir=img.getBoundingClientRect();return ir.width>0&&ir.left>=cr.left-1&&ir.right<=cr.right+1&&getComputedStyle(img).objectFit==="contain";}); })(),
    registrationBeforeActivities: (() => {const registration=document.querySelector("#prijava"),activities=document.querySelector("#aktivnosti");return !!registration&&!!activities&&!!(registration.compareDocumentPosition(activities)&Node.DOCUMENT_POSITION_FOLLOWING);})(),
    registrationFormWithinEarlySection: (() => {const section=document.querySelector("#prijava"),form=document.querySelector("#registracijski-obrazac");return !!section&&!!form&&section.contains(form);})(),
    registrationSectionCentered: (() => {const el=document.querySelector("#prijava"),r=el?.getBoundingClientRect();return !!r&&r.width>0&&r.left>=-1&&r.right<=window.innerWidth+1;})(),
    registrationSectionColumns: (() => {const el=document.querySelector("#prijava .registration-cta-layout");return el?getComputedStyle(el).gridTemplateColumns.trim().split(" ").length:0;})(),
    organizerSectionPresent: (() => {const el=document.querySelector("#organizator");return !!el&&!!el.querySelector(".organizer-photo-wrap img")&&!!el.querySelector(".organizer-contact-link");})(),
    organizerSectionCentered: (() => {const el=document.querySelector("#organizator"),r=el?.getBoundingClientRect();return !!r&&r.width>0&&r.left>=-1&&r.right<=window.innerWidth+1;})(),
    finisherAwardCardsPresent: document.querySelectorAll("#nagrade .finisher-award-card").length===2,
    dateRegistrationStart: document.querySelector("#rokovi .date-registration h3")?.textContent.trim()||"",
    mobileHeaderScriptLoaded: !!document.querySelector('script[src*="mobile-header.js"]'),
    santaRunwayReady: (() => { const runway=document.querySelector(".site-header .santa-runway"),walker=runway?.querySelector(".santa-walker"),brand=document.querySelector(".site-header .brand"),social=document.querySelector(".site-header .mobile-header-social"),header=document.querySelector(".site-header"); if(!runway||!walker||!brand||!social||!header)return false;if(window.innerWidth>760)return getComputedStyle(runway).display==="none";const r=runway.getBoundingClientRect(),wr=walker.getBoundingClientRect(),b=brand.getBoundingClientRect(),s=social.getBoundingClientRect(),h=header.getBoundingClientRect(),w=getComputedStyle(walker),reduced=matchMedia("(prefers-reduced-motion: reduce)").matches||document.documentElement.classList.contains("a11y-reduce-motion");return getComputedStyle(runway).display!=="none"&&r.width>=50&&r.width-wr.width>=18&&r.height>=35&&r.left>=b.right-1&&r.right<=s.left+1&&r.top>=h.top-1&&r.bottom<=h.bottom+1&&w.animationIterationCount==="infinite"&&w.animationName.startsWith("santa-route")&&(reduced||w.animationPlayState==="running"); })(),
    mobileHeroFits: (() => {
      if (window.innerWidth > 760) return true;
      const title = document.querySelector(".hero-copy h1");
      const r = title?.getBoundingClientRect();
      return !!r && r.width > 0 && r.left >= -1 && r.right <= window.innerWidth + 1
        && parseFloat(getComputedStyle(title).fontSize) >= 32;
    })(),
    mobileRegisterTarget: (() => {
      if (window.innerWidth > 760) return true;
      const button = document.querySelector(".hero-actions .button-register-open");
      const r = button?.getBoundingClientRect();
      return !!r && r.width > 0 && r.height >= 44 && r.left >= -1 && r.right <= window.innerWidth + 1;
    })(),
    mobileMenuTarget: (() => {
      if (window.innerWidth > 760) return true;
      const toggle = document.querySelector(".menu-toggle");
      const r = toggle?.getBoundingClientRect();
      if (toggle && getComputedStyle(toggle).display !== "none" && r?.width > 0 && r?.height > 0) {
        return r.width >= 44 && r.height >= 44;
      }
      const nav = document.querySelector("#glavna-navigacija");
      return !!nav && getComputedStyle(nav).display !== "none";
    })(),
    eventCardsFit: (() => {
      const grid=document.querySelector("#rezultati .event-results-grid");
      if(!grid)return false;
      if(grid.hidden)return document.querySelectorAll("#rezultati .event-result-card").length===5;
      return [...grid.querySelectorAll(".event-result-card")].every(card=>{const r=card.getBoundingClientRect();return r.width>0&&r.left>=-1&&r.right<=window.innerWidth+1;});
    })(),
    styledFilePicker: (() => { const input = document.querySelector("#issue-report-form input[type=file]"); return !!input && !!getComputedStyle(input,"::file-selector-button").borderRadius; })(),
    skyTogglePresent: !!document.querySelector("#sky-toggle"),
    auroraLayerPresent: !!document.querySelector("#aurora-sky-layer"),
    sixStepCards: document.querySelectorAll("#ucesce .steps-grid-six .step-card").length,
    nineActivityCards: document.querySelectorAll("#aktivnosti .activity-grid-premium .activity-tile-premium").length,
    stepIcons: document.querySelectorAll("#ucesce .steps-grid-six .step-icon, #ucesce .steps-grid-six svg").length,
    activityIcons: document.querySelectorAll("#aktivnosti .activity-grid-premium .activity-symbol, #aktivnosti .activity-grid-premium svg").length,
    faqTopics: document.querySelectorAll("#pitanja .faq-topic-grid > .faq-topic").length,
    faqQuestions: document.querySelectorAll("#pitanja .faq-topic .faq-item").length,
    faqTopicColumns: (() => { const grid = document.querySelector("#pitanja .faq-topic-grid"); return grid ? getComputedStyle(grid).gridTemplateColumns.split(/\s+/).length : 0; })(),
    faqTopicsFit: [...document.querySelectorAll("#pitanja .faq-topic")].every(card => { const r = card.getBoundingClientRect(); return r.width > 0 && r.left >= -1 && r.right <= window.innerWidth + 1; }),
    faqAnswerFontSize: (() => { const el = document.querySelector("#pitanja .faq-item > p"); return el ? parseFloat(getComputedStyle(el).fontSize) : 0; })(),
    faqBoldSubparts: [...document.querySelectorAll("#pitanja .faq-item > p strong")].length,
    headerSocialLinks: [...document.querySelectorAll(".site-header .mobile-header-social > a")].map(a=>({href:a.href,label:a.getAttribute("aria-label")||"",target:a.target,rel:a.rel,rect:(()=>{const r=a.getBoundingClientRect();return{left:r.left,right:r.right,width:r.width,height:r.height};})()})),
    
    privacyStylesheetLinked: !!document.querySelector('link[href*="privacy-policy.css"]'),
    privacyOverviewCards: document.querySelectorAll("#privatnost .privacy-overview-card").length,
    privacyBodyFontSize: (() => { const el=document.querySelector("#privatnost .privacy-card-content p"); return el?parseFloat(getComputedStyle(el).fontSize):0; })(),
    activityEvidenceReviewPresent: !!document.querySelector("#activity-evidence-review"),
    activityEvidenceChecklistCount: document.querySelectorAll("#activity-evidence-review .activity-evidence-check").length,
    activityEvidenceCssLoaded: !!document.querySelector('link[href*="activity-section-polish.css?v=20261208-05"]'),
    activityProofExampleCount: document.querySelectorAll("#dostava-aktivnosti .activity-proof-example").length,
    activityProofExampleColumns: (() => { const grid=document.querySelector("#dostava-aktivnosti .activity-proof-example-grid"); return grid?getComputedStyle(grid).gridTemplateColumns.split(/\s+/).length:0; })(),
    activityProofExamplesFit: (() => { const root=document.querySelector("#dostava-aktivnosti .activity-proof-examples"); const cards=[...document.querySelectorAll("#dostava-aktivnosti .activity-proof-example")]; if(!root||cards.length!==2)return false; const rr=root.getBoundingClientRect(); return rr.width>0&&rr.left>=-1&&rr.right<=window.innerWidth+1&&cards.every(card=>{const r=card.getBoundingClientRect();return r.width>0&&r.left>=rr.left-1&&r.right<=rr.right+1&&card.scrollWidth<=card.clientWidth+2;}); })(),
    activityProofExamplesLabelled: (() => { const good=document.querySelector("#activity-proof-valid-title"),bad=document.querySelector("#activity-proof-invalid-title"),note=document.querySelector("#dostava-aktivnosti .activity-proof-example-note"); return !!good&&!!bad&&!!note&&/prihvatljiv/i.test(good.textContent)&&/nije dovoljan/i.test(bad.textContent)&&/originalni snimak/i.test(note.textContent); })(),
     activityProofPointsCount: document.querySelectorAll("#dostava-aktivnosti .activity-proof-points > article").length,
     activityProofPointsColumns: (() => { const grid=document.querySelector("#dostava-aktivnosti .activity-proof-points"); return grid?getComputedStyle(grid).gridTemplateColumns.split(/\s+/).length:0; })(),
     activityProofPointsFit: (() => { const root=document.querySelector("#dostava-aktivnosti .activity-proof-points"); if(!root)return false; const rr=root.getBoundingClientRect(); return rr.width>0&&rr.left>=-1&&rr.right<=window.innerWidth+1&&[...root.children].every(card=>{const r=card.getBoundingClientRect();return r.width>0&&r.left>=rr.left-1&&r.right<=rr.right+1&&card.scrollWidth<=card.clientWidth+2;}); })(),
     activitySubmitPanelFits: (() => { const el=document.querySelector("#dostava-aktivnosti"); if(!el)return false; const r=el.getBoundingClientRect(); return r.width>0&&r.left>=-1&&r.right<=window.innerWidth+1&&el.scrollWidth<=el.clientWidth+2; })(),
     activitySubmitIntroDesktopLineFits: (() => { const el=document.querySelector("#dostava-aktivnosti .activity-submit-intro-line"); if(!el)return false; if(window.innerWidth<1024)return true; const st=getComputedStyle(el); return st.whiteSpace==="nowrap"&&el.scrollWidth<=el.clientWidth+1; })(),
     activitySubmitIntroDesktopLineDebug: (() => { const el=document.querySelector("#dostava-aktivnosti .activity-submit-intro-line"),card=document.querySelector("#dostava-aktivnosti"); if(!el)return null; const st=getComputedStyle(el),r=el.getBoundingClientRect(),cr=card?.getBoundingClientRect(); const found=[]; for(const sheet of document.styleSheets){try{const walk=rules=>{for(const rule of rules){if(rule.selectorText?.includes("activity-submit-intro-line"))found.push({selector:rule.selectorText,css:rule.style.cssText,media:rule.parentRule?.conditionText||"",matches:!rule.parentRule?.conditionText||matchMedia(rule.parentRule.conditionText).matches});if(rule.cssRules)walk(rule.cssRules);}};walk(sheet.cssRules);}catch{}} return {whiteSpace:st.whiteSpace,fontSize:st.fontSize,maxWidth:st.maxWidth,width:r.width,clientWidth:el.clientWidth,scrollWidth:el.scrollWidth,cardWidth:cr?.width,cardClientWidth:card?.clientWidth,matches:el.matches("html body #glavni-sadrzaj #dostava-aktivnosti .registration-card-heading .activity-submit-intro-line"),media1024:matchMedia("(min-width:1024px)").matches,found}; })(),
     activityProofDesktopLineFits: (() => { const el=document.querySelector("#dostava-aktivnosti .activity-proof-desktop-line"); if(!el)return false; if(window.innerWidth<1024)return true; const st=getComputedStyle(el); return st.whiteSpace==="nowrap"&&el.scrollWidth<=el.clientWidth+1; })(),
     activityReviewDesktopLineFits: (() => { const el=document.querySelector(".activity-review-flow .activity-review-desktop-line"); if(!el)return false; if(window.innerWidth<1024)return true; const st=getComputedStyle(el); return st.whiteSpace==="nowrap"&&el.scrollWidth<=el.clientWidth+1; })(),
     extendedCountdownCopyPresent: !!document.querySelector(".extended-countdown-copy")?.textContent.trim(),
     extendedCountdownLink: document.querySelector(".extended-countdown-cta")?.getAttribute("href")==="#dostava-aktivnosti",
     extendedCountdownUnitCount: document.querySelectorAll("#extended-period-countdown .countdown-unit").length,
     extendedCountdownColumns: (() => { const grid=document.querySelector("#extended-period-countdown"); return grid?getComputedStyle(grid).gridTemplateColumns.split(/\s+/).length:0; })(),
     extendedCountdownFits: (() => { const section=document.querySelector(".extended-countdown-section"),shell=section?.querySelector(".extended-countdown-shell"),grid=section?.querySelector("#extended-period-countdown"); if(!section||!shell||!grid)return false; const sr=section.getBoundingClientRect(),gr=grid.getBoundingClientRect(); return sr.width>0&&sr.left>=-1&&sr.right<=window.innerWidth+1&&shell.scrollWidth<=shell.clientWidth+2&&gr.left>=sr.left-1&&gr.right<=sr.right+1&&[...grid.children].every(unit=>{const r=unit.getBoundingClientRect();return r.width>0&&r.left>=gr.left-1&&r.right<=gr.right+1&&unit.scrollWidth<=unit.clientWidth+2;}); })(),
      extendedCountdownFitDebug: (() => { const section=document.querySelector(".extended-countdown-section"),shell=section?.querySelector(".extended-countdown-shell"),grid=section?.querySelector("#extended-period-countdown"); if(!section||!shell||!grid)return null; const rect=e=>{const r=e.getBoundingClientRect();return {left:r.left,right:r.right,width:r.width,clientWidth:e.clientWidth,scrollWidth:e.scrollWidth};}; return {section:rect(section),shell:rect(shell),grid:rect(grid),units:[...grid.children].map(rect),shellStyle:{boxSizing:getComputedStyle(shell).boxSizing,overflow:getComputedStyle(shell).overflow,display:getComputedStyle(shell).display,gridTemplateColumns:getComputedStyle(shell).gridTemplateColumns}}; })(),
    activityReviewStepCount: document.querySelectorAll(".activity-review-flow .activity-review-steps > article").length,
    activityReviewColumns: (() => { const grid=document.querySelector(".activity-review-flow .activity-review-steps"); return grid?getComputedStyle(grid).gridTemplateColumns.split(/\s+/).length:0; })(),
    activityReviewFlowFits: (() => { const section=document.querySelector(".activity-review-flow"),grid=section?.querySelector(".activity-review-steps"),cards=[...(grid?.querySelectorAll(":scope > article")||[])]; if(!section||!grid||cards.length!==4)return false; const s=section.getBoundingClientRect(); return s.width>0&&s.left>=-1&&s.right<=window.innerWidth+1&&cards.every(card=>{const r=card.getBoundingClientRect();return r.width>0&&r.left>=s.left-1&&r.right<=s.right+1&&card.scrollWidth<=card.clientWidth+2;}); })(),
    activityReviewLinks: (() => { const status=document.querySelector(".activity-review-flow a[href='#provjera-statusa']"),awards=document.querySelector(".activity-review-flow a[href='#nagrade']"); return !!status&&!!awards; })(),
     activityReviewBodyFontSize: (() => { const el=document.querySelector(".activity-review-flow .activity-review-steps p"); return el?parseFloat(getComputedStyle(el).fontSize):0; })(),
     activityReviewNoteFontSize: (() => { const el=document.querySelector(".activity-review-flow .activity-review-note"); return el?parseFloat(getComputedStyle(el).fontSize):0; })(),
     activityReviewMobileLinkHeight: (() => { const el=document.querySelector(".activity-review-flow .activity-review-step-link"); return el?el.getBoundingClientRect().height:0; })(),
    activityContentSafe: (() => {
      const cards = [...document.querySelectorAll("#aktivnosti .activity-tile-premium")];
      return cards.length === 9 && cards.every(card => {
        const box = card.getBoundingClientRect();
        const title = card.querySelector("strong")?.getBoundingClientRect();
        const description = card.querySelector("small");
        const desc = description?.getBoundingClientRect();
        const titleFits = !!title && title.top >= box.top + 40
          && title.left >= box.left && title.right <= box.right + 1 && title.bottom <= box.bottom + 1;
        const descriptionFits = !description || (!!desc && desc.top >= title.bottom - 1
          && desc.left >= box.left && desc.right <= box.right + 1 && desc.bottom <= box.bottom + 1);
        return titleFits && descriptionFits && !!card.querySelector("strong")?.textContent.trim();
      });
    })(),
    ninthActivityCentered: (() => {
      const cards = [...document.querySelectorAll("#aktivnosti .activity-tile-premium")];
      if (cards.length !== 9 || window.innerWidth > 1023 || window.innerWidth <= 380) return true;
      const r = cards[8].getBoundingClientRect();
      return Math.abs((r.left + r.right) / 2 - window.innerWidth / 2) <= 8;
    })(),
    stepGridColumns: (() => { const grid = document.querySelector("#ucesce .steps-grid-six"); return grid ? getComputedStyle(grid).gridTemplateColumns.split(/\s+/).length : 0; })(),
    activityGridColumns: (() => { const grid = document.querySelector("#aktivnosti .activity-grid-premium"); return grid ? getComputedStyle(grid).gridTemplateColumns.split(/\s+/).length : 0; })(),
    participantCardsFit: [...document.querySelectorAll("#ucesce .step-card, #aktivnosti .activity-tile-premium")].every(card => { const r = card.getBoundingClientRect(); return r.width > 0 && r.left >= -1 && r.right <= window.innerWidth + 1; }),
    workflowShortcuts: document.querySelectorAll("#ucesce .race-workflow-quicklinks > a").length,
    privacyDisclosures: document.querySelectorAll(".privacy-grid details.privacy-card").length,
    privacyMobileCardCollapsed: (() => { const card = document.querySelector(".privacy-card-desktop-only"); return !card || window.innerWidth > 760 || (card.getClientRects().length > 0 && !card.open); })()
  }));
  assert.ok(metrics.title.toLocaleLowerCase("bs").includes("virtualna novogodišnja trka"), `${label}: page title`);
  assert.deepEqual(metrics.missingAnchors, [], `${label}: broken in-page links`);
  assert.deepEqual(metrics.duplicateIds, [], `${label}: duplicate IDs`);
  assert.equal(metrics.floatingProgressWidgetRemoved, true, `${label}: floating progress button is removed from the footer area`);
  assert.equal(metrics.participantProgressSectionPresent, true, `${label}: full participant progress form remains available`);
  assert.equal(metrics.registrationSettingsLoaded, true, `${label}: registration uses verified central event settings`);
  assert.equal(metrics.registrationDisabled, !metrics.registrationOpen, `${label}: registration form follows the central registration window`);
  assert.equal(metrics.registrationOpen, metrics.eventStatus === "open", `${label}: header status and registration form share one schedule`);
  assert.equal(metrics.activitySettingsLoaded, true, `${label}: activity form loads central event settings`);
  assert.ok(metrics.eventCountdownPresent, `${label}: event stage/countdown is shown`);
  assert.equal(metrics.challengeDesktopLayout, true, `${label}: desktop challenge card uses the structured grid layout`);
  assert.equal(metrics.desktopNavigationHealthy, true, `${label}: desktop navigation groups are aligned without overflow or overlap: ${JSON.stringify(metrics.desktopNavigationDetails)}`);
  assert.equal(metrics.clockDateInline, true, `${label}: clock and date share one baseline`);
  assert.equal(metrics.metadataAligned, true, `${label}: header metadata follows the responsive alignment`);
  assert.equal(metrics.compactMobileDate, true, `${label}: secondary clock/weather metadata is hidden on mobile`);
  assert.equal(metrics.mobileButtonIconsHidden, true, `${label}: decorative button icons are hidden on mobile`);
  assert.deepEqual(metrics.mobileButtonTextIssues, [], `${label}: mobile controls need visible text or an accessible name: ${JSON.stringify(metrics.mobileButtonTextIssues)}`);
  assert.equal(typeof metrics.mobileAdminButtonFullWidth === "object" ? metrics.mobileAdminButtonFullWidth.ok : metrics.mobileAdminButtonFullWidth, true, `${label}: admin entry is a full-width colored mobile button: ${JSON.stringify(metrics.mobileAdminButtonFullWidth)}`);
  assert.equal(metrics.mobileStepNumbersAtTopRight, true, `${label}: participant step numbers sit in the top-right card corner`);
  assert.equal(metrics.mobileRegistrationCentered, true, `${label}: registration CTA is centered on mobile`);
  assert.equal(metrics.registrationBeforeActivities, true, `${label}: registration appears before the activity catalogue`);
  assert.equal(metrics.registrationFormWithinEarlySection, true, `${label}: the real registration form is in the early conversion section`);
  assert.equal(metrics.registrationSectionCentered, true, `${label}: registration section stays inside the viewport`);
  assert.equal(metrics.registrationSectionColumns, windowWidthForLabel(label) > 980 ? 2 : 1, `${label}: registration uses a balanced desktop or stacked layout`);
  assert.equal(metrics.organizerSectionPresent, true, `${label}: organiser and review process are represented`);
  assert.equal(metrics.organizerSectionCentered, true, `${label}: organiser section stays inside the viewport`);
  assert.equal(metrics.finisherAwardCardsPresent, true, `${label}: digital medal and diploma are shown as finisher awards`);
  assert.ok(metrics.dateRegistrationStart.startsWith("01.12.2026."), `${label}: displayed registration start date matches the published schedule`);
  assert.equal(metrics.contactSocialButtonsRemoved, true, `${label}: Facebook and Instagram buttons are removed from the contact section`);
  assert.equal(metrics.winterDividersHidden, true, `${label}: snowflake section dividers are hidden on every viewport`);
  assert.equal(metrics.contactSnowflakeRemoved, true, `${label}: decorative snowflake is removed from the contact section`);
  assert.equal(metrics.interfaceFinishCssLinked, true, `${label}: final public UI stylesheet is loaded`);
  assert.equal(metrics.mobileLeaderboardTableLayout, true, `${label}: mobile leaderboard retains the desktop table structure inside its own scroller`);
  assert.equal(metrics.mobileAwardCardsFit, true, `${label}: mobile finisher medal and certificate visuals remain fully inside their cards: ${JSON.stringify(metrics.mobileAwardCardsDetails)}`);
  assert.equal(metrics.mobileHeaderSticky, true, `${label}: mobile header remains sticky while scrolling`);
  assert.equal(metrics.mobileHeaderSocialVisibility, true, `${label}: social icons are hidden on desktop and visible inside the mobile header`);
  assert.equal(metrics.mobileHeaderSocialBackground, true, `${label}: mobile header social icons have a visible background and fit the header`);
  assert.equal(metrics.mobileHeaderScriptLoaded, true, `${label}: footer-aware mobile header behaviour is loaded`);
  assert.equal(metrics.santaRunwayReady, true, `${label}: 2D Santa animation is constrained to the available mobile header space`);
  assert.equal(metrics.mobileHeroFits, true, `${label}: hero heading fits the viewport with readable type`);
  assert.equal(metrics.mobileRegisterTarget, true, `${label}: registration CTA fits and has a usable touch height`);
  assert.equal(metrics.mobileMenuTarget, true, `${label}: menu button meets the 44px touch target`);
  assert.equal(metrics.eventCardsFit, true, `${label}: event statistic cards fit the viewport`);
  assert.equal(metrics.styledFilePicker, true, `${label}: problem-report file picker has a styled button`);
  assert.equal(metrics.skyTogglePresent, true, `${label}: aurora and stars toggle is available`);
  assert.equal(metrics.auroraLayerPresent, true, `${label}: full-page night-sky layer is present`);
  assert.equal(metrics.sixStepCards, 6, `${label}: participant workflow contains six steps`);
  assert.equal(metrics.nineActivityCards, 9, `${label}: all nine participation options are present`);
  assert.equal(metrics.stepIcons, 0, `${label}: participant journey cards remain icon-free`);
  assert.equal(metrics.activityIcons, 0, `${label}: activity cards remain icon-free`);
  assert.equal(metrics.faqTopics, 4, `${label}: FAQ is organized into four topic groups`);
  assert.equal(metrics.faqQuestions, 21, `${label}: all twenty-one FAQ answers remain present`);
  assert.equal(metrics.activityReviewStepCount, 4, `${label}: activity review process has four clear steps`);
  assert.equal(metrics.activityReviewColumns, windowWidthForLabel(label) > 1100 ? 4 : windowWidthForLabel(label) > 760 ? 2 : 1, `${label}: activity review guide uses the planned desktop, tablet and mobile grids`);
  assert.equal(metrics.activityReviewFlowFits, true, `${label}: activity review cards fit without horizontal overflow`);
  assert.equal(metrics.activityReviewLinks, true, `${label}: activity review links lead to participant status and awards`);
   assert.ok(metrics.activityReviewBodyFontSize >= (windowWidthForLabel(label) <= 760 ? 12.5 : 12), `${label}: activity review copy remains readable`);
   assert.ok(metrics.activityReviewNoteFontSize >= 11.5, `${label}: activity review note remains readable`);
   if(windowWidthForLabel(label) > 0 && windowWidthForLabel(label) <= 760) assert.ok(metrics.activityReviewMobileLinkHeight >= 40, `${label}: activity review links have comfortable touch height`);
   assert.equal(metrics.activityProofPointsCount, 3, `${label}: all three activity evidence preparation steps are present`);
   assert.equal(metrics.activityProofPointsColumns, windowWidthForLabel(label) > 1023 ? 3 : windowWidthForLabel(label) > 760 ? 2 : 1, `${label}: evidence preparation cards use the desktop, tablet and phone grid`);
   assert.equal(metrics.activityProofPointsFit, true, `${label}: evidence preparation cards fit their panel`);
   assert.equal(metrics.activitySubmitPanelFits, true, `${label}: activity submission and guidance panel fits the viewport`);
   assert.equal(metrics.activitySubmitIntroDesktopLineFits, true, `${label}: activity submission explanation is a single line on desktop: ${JSON.stringify(metrics.activitySubmitIntroDesktopLineDebug)}`);
   assert.equal(metrics.activityProofDesktopLineFits, true, `${label}: screenshot requirements are a single line on desktop`);
   assert.equal(metrics.activityReviewDesktopLineFits, true, `${label}: four-step introduction is a single line on desktop`);
   assert.equal(metrics.extendedCountdownCopyPresent, true, `${label}: extended deadline countdown has explanatory copy`);
   assert.equal(metrics.extendedCountdownLink, true, `${label}: extended deadline countdown links to evidence instructions`);
   assert.equal(metrics.extendedCountdownUnitCount, 4, `${label}: extended deadline countdown keeps four time units`);
   assert.equal(metrics.extendedCountdownColumns, windowWidthForLabel(label) <= 760 ? 2 : 4, `${label}: extended deadline countdown uses four desktop tiles and a two-by-two phone grid`);
   assert.equal(metrics.extendedCountdownFits, true, `${label}: extended deadline countdown fits without overflow: ${JSON.stringify(metrics.extendedCountdownFitDebug)}`);
  assert.equal(metrics.headerSocialLinks.length, 2, `${label}: Facebook and Instagram links are present in the mobile header`);
  assert.deepEqual(metrics.headerSocialLinks.map(x=>x.href), ["https://www.facebook.com/xcelenge","https://www.instagram.com/itsmakisha"], `${label}: header social links open the organiser profiles`);
  assert.ok(metrics.headerSocialLinks.every(x=>x.label && (label.startsWith("desktop") || (x.rect.width>=31 && x.rect.height>=31))), `${label}: header social links retain accessible labels and mobile hit areas: ${JSON.stringify(metrics.headerSocialLinks)}`);
  assert.equal(metrics.supportDatesCssLinked, true, `${label}: new issue support and dates stylesheet is loaded`);
  assert.ok(metrics.issueReportPresent && metrics.issueReportCentered && metrics.issueReportCardFits, `${label}: issue report and its form are centered and fit their card`);
  assert.equal(metrics.issueReportColumnCount, windowWidthForLabel(label) > 980 ? 2 : 1, `${label}: issue report uses a balanced desktop or stacked mobile layout`);
  assert.ok(metrics.issueReportControlsFit && metrics.issueReportRequiredFields, `${label}: issue report controls fit and all required form fields remain available`);
  assert.equal(metrics.issueReportCopyCentered, true, `${label}: issue-report explanatory copy is centered`);
  assert.equal(metrics.issueReportFormHeadingCentered, true, `${label}: technical and organisational report heading is centered`);
  assert.equal(metrics.quickGuideCentered, true, `${label}: participant status quick guide heading is centered`);
  if(windowWidthForLabel(label)>760) assert.ok(metrics.extendedCountdownTopGap >= 50, `${label}: extended countdown has enough separation from the open-registration banner`);
  assert.ok(metrics.extendedCountdownRemainingFontSize >= (windowWidthForLabel(label)<=760?10:12), `${label}: extended countdown label is enlarged and readable`);
  assert.ok(metrics.tuzlaBookPresent&&metrics.tuzlaBookBeforeVideo&&metrics.tuzlaBookCssLinked&&metrics.tuzlaBookScriptLinked&&metrics.tuzlaBookCoverPresent&&metrics.tuzlaBookControlsPresent, `${label}: interactive history book is placed above the Tuzla video and all assets/controls are linked`);
  assert.equal(metrics.videoManualStartPresent, true, `${label}: video player remains unloaded until the visitor presses Play`);
  assert.equal(metrics.videoStartButtonCentered, true, `${label}: manual video start control is centred in the player frame`);
  assert.equal(metrics.postcardIntroRemoved, true, `${label}: the extra postcards introduction paragraph is absent`);
  assert.equal(metrics.tuzlaStoryParagraphRemoved, true, `${label}: the paragraph under the Tuzla story heading is removed`);
  assert.equal(metrics.countdownCarouselSlides, 3, `${label}: New Year, Catholic Christmas and Orthodox Christmas each have a full-size countdown panel`);
  assert.equal(metrics.countdownCarouselControls&&metrics.countdownCarouselScriptLinked, true, `${label}: full-size countdown carousel controls and script are loaded`);
  assert.equal(metrics.countdownPanelsShareBaseStyle, true, `${label}: all event panels share the same original countdown geometry and styling`);
  assert.equal(metrics.countdownPanelsHaveDifferentBackgrounds, true, `${label}: each event panel has its own background colour`);
  assert.equal(metrics.postcardDesktopHeightsEqual, true, `${label}: archive postcards share equal desktop heights`);
  assert.equal(metrics.newYearTitleSpacing, true, `${label}: countdown heading contains one natural word space`);
  assert.equal(metrics.footerUpdatedPresent, true, `${label}: footer shows only the latest update date and no version identifier`);

  assert.ok(metrics.dateSectionPresent && metrics.dateSectionCentered, `${label}: key dates section is centered and visible`);
  assert.equal(metrics.dateSectionColumnCount, windowWidthForLabel(label) > 980 ? 2 : 1, `${label}: key dates use a stable desktop or stacked mobile layout`);
  assert.equal(metrics.dateRowCount, 4, `${label}: all four key date milestones are present`);
  assert.ok(metrics.dateMarkersAligned, `${label}: milestone number circles are consistently aligned within their cards`);
  assert.ok(metrics.dateContentFits && metrics.dateRowsDoNotOverlap, `${label}: date titles and descriptions do not overflow or overlap`);
  assert.equal(metrics.privacyStylesheetLinked, true, `${label}: dedicated privacy stylesheet is linked`);
  assert.equal(metrics.privacyOverviewCards, 3, `${label}: privacy overview is present`);
  assert.equal(metrics.activityProofExampleCount, 2, `${label}: both acceptable and incomplete activity proof examples are present`);
  assert.equal(metrics.activityProofExampleColumns, windowWidthForLabel(label) <= 760 ? 1 : 2, `${label}: activity proof examples use the responsive grid`);
  assert.equal(metrics.activityProofExamplesFit, true, `${label}: activity proof examples fit their container without horizontal overflow`);
  assert.equal(metrics.activityProofExamplesLabelled, true, `${label}: evidence examples are clearly explained as examples, with original proof required`);
  assert.equal(metrics.activityEvidenceReviewPresent, true, `${label}: local evidence review module is present`);
  assert.equal(metrics.activityEvidenceChecklistCount, 3, `${label}: date, activity type and distance checks are available`);
  assert.equal(metrics.activityEvidenceCssLoaded, true, `${label}: dedicated responsive evidence styling is loaded`);
  assert.ok(metrics.privacyBodyFontSize >= (windowWidthForLabel(label) <= 760 ? 14 : 14.5), `${label}: privacy text is readable`);
  assert.equal(metrics.faqTopicColumns, windowWidthForLabel(label) <= 760 ? 1 : 2, `${label}: FAQ topic grid uses the correct responsive layout`);
  assert.equal(metrics.faqTopicsFit, true, `${label}: FAQ topic panels stay within the viewport`);
  assert.equal(metrics.activityContentSafe, true, `${label}: activity labels do not overlap their number markers or card edges`);
  assert.equal(metrics.ninthActivityCentered, true, `${label}: final activity card is centered on two-column layouts`);
  assert.equal(metrics.stepGridColumns, windowWidthForLabel(label) <= 760 ? 1 : windowWidthForLabel(label) <= 1023 ? 2 : 3, `${label}: participant steps use the correct responsive grid`);
  assert.equal(metrics.activityGridColumns, windowWidthForLabel(label) <= 380 ? 1 : windowWidthForLabel(label) <= 1023 ? 2 : 3, `${label}: nine activities use the correct responsive grid`);
  assert.equal(metrics.participantCardsFit, true, `${label}: participant cards stay within the viewport`);
  assert.equal(metrics.workflowShortcuts, 4, `${label}: all four workflow shortcuts are present`);
  assert.equal(metrics.privacyDisclosures, 10, `${label}: all ten privacy sections are interactive disclosures`);
  assert.equal(metrics.privacyMobileCardCollapsed, true, `${label}: mobile privacy disclosure is visible but initially collapsed`);
  if (label === "desktop") {
    assert.equal(await page.locator(".hero-challenge-track > .hero-event-card").count(), 1, "desktop: only the main-period hero card remains");
    assert.equal(await page.locator(".challenge-info-card, .hero-challenge-controls, #hero-challenge-open-info").count(), 0, "desktop: secondary card and tear-open controls are removed");
  }
  if (label.startsWith("mobile")) {
    const menuToggle = page.locator(".menu-toggle");
    if (await menuToggle.isVisible() && await menuToggle.getAttribute("aria-expanded") !== "true") await menuToggle.click();
    const skyToggle = page.locator("#sky-toggle");
    await skyToggle.waitFor({ state: "visible", timeout: 5000 });
    // The mobile drawer is intentionally scrollable; bring lower settings
    // controls into its visible scrollport before checking the actual hit target.
    await skyToggle.scrollIntoViewIfNeeded();
    const skyHitTarget = await skyToggle.evaluate(node => {
      const r = node.getBoundingClientRect();
      const x = r.left + r.width / 2;
      const y = r.top + r.height / 2;
      const hit = document.elementFromPoint(x, y);
      const describe = el => el ? {
        tag: el.tagName, id: el.id, className: typeof el.className === "string" ? el.className : "",
        outerHTML: el.outerHTML.slice(0, 360),
        rect: (() => { const b = el.getBoundingClientRect(); return {left:b.left,top:b.top,right:b.right,bottom:b.bottom,width:b.width,height:b.height}; })(),
        position: getComputedStyle(el).position, zIndex: getComputedStyle(el).zIndex, pointerEvents: getComputedStyle(el).pointerEvents
      } : null;
      return { ok:!!hit && (hit === node || node.contains(hit)), point:{x,y}, button:describe(node), hit:describe(hit) };
    });
    assert.equal(skyHitTarget.ok, true, `${label}: sky toggle hit test failed: ${JSON.stringify(skyHitTarget)}`);
    const navMetrics = await page.locator("#glavna-navigacija").evaluate(node => {
      const r = node.getBoundingClientRect();
      return { left:r.left, right:r.right, viewportWidth:window.innerWidth, width:node.clientWidth, scrollWidth:node.scrollWidth,
        links:[...node.querySelectorAll(":scope > a")].filter(a => a.getClientRects().length).map(a => a.getBoundingClientRect().height) };
    });
    assert.ok(navMetrics.left >= -1 && navMetrics.right <= navMetrics.viewportWidth + 1, `${label}: mobile menu stays inside the screen`);
    assert.ok(navMetrics.scrollWidth <= navMetrics.width + 1, `${label}: mobile menu has no horizontal overflow`);
    assert.ok(navMetrics.links.every(height => height >= 40), `${label}: mobile menu links remain easy to tap`);
    assert.equal(await page.locator(".hero-challenge-track > .hero-event-card").count(), 1, `${label}: only the main-period hero card is present`);
  }
  const skyToggle = page.locator("#sky-toggle");
  if (await skyToggle.getAttribute("aria-pressed") === "true") await skyToggle.click();
  if (await skyToggle.getAttribute("aria-pressed") !== "true") await skyToggle.click();
  assert.equal(await skyToggle.getAttribute("aria-pressed"), "true", `${label}: aurora toggle activates regardless of saved preference`);
  assert.ok(await page.locator("#starfield-layer .aurora-star").count() >= (windowWidthForLabel(label) <= 760 ? 25 : 45), `${label}: night sky uses a restrained responsive starfield`);
  assert.ok(metrics.contactFormPresent, `${label}: contact form is present`);
  assert.ok(metrics.contactFormEndpoint.endsWith("/functions/v1/submit-contact-message"), `${label}: contact form uses the shared secure Supabase endpoint`);
  assert.ok(metrics.globalSnowLayer, `${label}: snowfall layer covers the viewport globally`);
  assert.ok(metrics.ageFieldPresent, `${label}: required participant age field is present`);
  assert.ok(metrics.clubFieldPresent, `${label}: optional participant club field is present`);
  assert.equal(metrics.activityDisabled, !metrics.activityWindowOpen, `${label}: activity submission opens automatically during the published activity period`);
  assert.equal(metrics.minorOptionPresent, false, `${label}: unverified minor registration must not be offered`);
  assert.ok(metrics.ogImage.endsWith("/assets/social-preview.svg"), `${label}: branded OG image configured`);
  assert.ok(metrics.viewport.includes("width=device-width"), `${label}: responsive viewport`);
  assert.ok(metrics.viewport.includes("viewport-fit=cover"), `${label}: iOS safe-area viewport support`);
  assert.equal(metrics.aggregateStatsHidden, true, `${label}: requested community aggregate cards and club directory are hidden`);
  assert.ok(metrics.leaderboardPresent, `${label}: public leaderboard is present`);
  assert.equal(metrics.leaderboardColumns, 4, `${label}: leaderboard exposes only rank, consent-safe participant label, activity count and approved kilometres`);
  assert.equal(metrics.leaderboardSortButtonsPresent, true, `${label}: leaderboard uses direct click-to-sort buttons instead of a dropdown`);
  assert.ok(metrics.leaderboardCentered, `${label}: public ranking card is centered in the viewport`);
  assert.ok(metrics.leaderboardContentCentered, `${label}: public ranking heading and controls are centered`);
  assert.ok(metrics.finisherWallCentered, `${label}: complete finisher wall card is centered`);
  if(label.startsWith("desktop")) assert.ok(metrics.finisherWallGap <= 100, `${label}: finisher wall follows the results without an oversized blank spacer (gap ${metrics.finisherWallGap}px)`);
  assert.equal(metrics.accessibilityDesktopIconOnly, true, `${label}: desktop accessibility launcher has a transparent shell and gold icon: ${JSON.stringify(metrics.accessibilityDesktopDetails)}`);
  assert.equal(metrics.accessibilityMobileHeader, true, `${label}: mobile accessibility launcher matches the header social icons`);
  assert.ok(metrics.medalCheckPresent && metrics.medalCheckBeforeLeaderboard, `${label}: digital medal CTA is prominent above public ranking`);
  assert.ok(metrics.medalCheckCentered, `${label}: digital medal CTA is centered and within viewport`);
  assert.ok(metrics.volunteerSectionPresent && metrics.volunteerCopyPresent, `${label}: volunteer programme information is present`);
  assert.ok(metrics.volunteerSectionCentered && metrics.volunteerFormCentered, `${label}: volunteer section and form are centered within the page panel`);
  assert.ok(metrics.volunteerFormPresent && metrics.volunteerRequiredFields, `${label}: volunteer form retains all required data fields`);
  assert.ok(metrics.volunteerPrivacyLink, `${label}: volunteer consent links to privacy policy`);
  assert.equal(metrics.volunteerProcessSteps, 3, `${label}: volunteer application process has three clear steps`);
  assert.ok(metrics.communityLayoutCssLinked, `${label}: new community layout stylesheet is loaded`);
  assert.ok(metrics.worldMapPresent, `${label}: aggregated participant world map is present`);
  assert.ok(metrics.finisherWallPresent, `${label}: verified finisher wall is present`);
  assert.ok(metrics.eventCalendarPresent, `${label}: event calendar is present`);
  assert.ok(metrics.finalReportHidden, `${label}: final report remains hidden before the event period ends`);
  assert.equal(metrics.challengeDistance.hasDescription, false, `${label}: minimum-distance explanatory text is removed`);
  assert.equal(metrics.challengeDistance.labelText, "MINIMALNA DISTANCA", `${label}: minimum-distance heading is visible`);
  assert.equal(metrics.challengeDistance.accessibleLabel, "Minimalna distanca: 4 kilometra", `${label}: minimum distance remains accessible to screen readers`);
  assert.equal(metrics.challengeDistance.valueTarget, "4", `${label}: minimum distance remains 4 KM`);
  assert.ok(metrics.challengeDistance.labelCenterDelta !== null && metrics.challengeDistance.labelCenterDelta <= 6, `${label}: minimum-distance heading is centred`);
  assert.ok(metrics.challengeDistance.valueCenterDelta !== null && metrics.challengeDistance.valueCenterDelta <= 6, `${label}: minimum-distance number is centred`);
  for (const [messageName, message] of Object.entries(metrics.participantStatusHelperBoxes)) {
    assert.ok(message?.text, `${label}: participant status ${messageName} helper text is present`);
    assert.equal(message.backgroundColor, "rgba(0, 0, 0, 0)", `${label}: participant status ${messageName} has no colored background`);
    assert.equal(message.backgroundImage, "none", `${label}: participant status ${messageName} has no background image`);
    assert.ok(message.borderWidths.every(width => width === "0px"), `${label}: participant status ${messageName} has no border`);
    assert.ok(message.padding.every(value => value === "0px"), `${label}: participant status ${messageName} has no box padding`);
    assert.equal(message.boxShadow, "none", `${label}: participant status ${messageName} has no box shadow`);
  }
  assert.ok(metrics.scrollWidth <= metrics.width + 1, `${label}: horizontal overflow ${metrics.scrollWidth}px > ${metrics.width}px`);
  if (label.startsWith("mobile")) {
    await page.locator(".site-footer").scrollIntoViewIfNeeded();
    const footerHeader = await page.locator(".site-header").evaluate(node => ({
      visible: getComputedStyle(node).visibility !== "hidden",
      ariaHidden: node.getAttribute("aria-hidden"),
      position: getComputedStyle(node).position,
      hasFooterHideClass: node.classList.contains("is-footer-visible")
    }));
    assert.equal(footerHeader.visible, true, `${label}: sticky header stays visible at the footer`);
    assert.equal(footerHeader.ariaHidden, "false", `${label}: sticky header remains available to assistive technology while scrolling`);
    assert.equal(footerHeader.position, "sticky", `${label}: sticky header remains fixed in the viewport`);
    assert.equal(footerHeader.hasFooterHideClass, false, `${label}: scrolling does not apply the footer hide state`);
    const footerMovement = await page.locator(".site-header .santa-walker").evaluate(async node => {
      const route = [...node.getAnimations()].find(animation => animation.animationName.startsWith("santa-route"));
      if (route) route.currentTime = 1000; // verify the walking segment while the page is at its footer
      let min = Infinity, max = -Infinity;
      const started = performance.now();
      await new Promise(resolve => {
        const sample = now => {
          const left = node.getBoundingClientRect().left;
          min = Math.min(min, left);
          max = Math.max(max, left);
          if (now - started < 2300) requestAnimationFrame(sample);
          else resolve();
        };
        requestAnimationFrame(sample);
      });
      return { range:max-min, playState:getComputedStyle(node).animationPlayState };
    });
    assert.ok(footerMovement.range >= 3 && footerMovement.playState === "running",
      `${label}: Santa continues moving when the page is scrolled to the footer: ${JSON.stringify(footerMovement)}`);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  }

  if (label === "mobile-390") {
    const mobileMenu = page.locator(".menu-toggle");
    if (await mobileMenu.isVisible() && await mobileMenu.getAttribute("aria-expanded") === "true") {
      await mobileMenu.click();
    }
    await page.locator("#organizator").scrollIntoViewIfNeeded();
    await page.waitForTimeout(450);
    const organiserLayout = await page.evaluate(() => {
      const section = document.querySelector("#organizator");
      const wrapper = section?.querySelector(":scope > .organizer-layout");
      const image = wrapper?.querySelector(".organizer-photo-wrap img");
      const rect = node => { const r=node?.getBoundingClientRect(); return r?{top:Math.round(r.top),bottom:Math.round(r.bottom),left:Math.round(r.left),right:Math.round(r.right),width:Math.round(r.width),height:Math.round(r.height)}:null; };
      return {
        section:rect(section), wrapper:rect(wrapper), image:rect(image),
        sectionDisplay:section?getComputedStyle(section).display:"",
        sectionMinHeight:section?getComputedStyle(section).minHeight:"",
        wrapperColumns:wrapper?getComputedStyle(wrapper).gridTemplateColumns:"",
        previous:rect(section?.previousElementSibling),
        next:rect(section?.nextElementSibling),
        viewport:window.innerWidth,
        scrollWidth:document.documentElement.scrollWidth
      };
    });
    console.log("MOBILE_ORGANISER_VISUAL "+JSON.stringify(organiserLayout));
    await page.screenshot({path:"artifacts/mobile-390-organiser-context.png",fullPage:false});
    await page.locator("#organizator").screenshot({path:"artifacts/mobile-390-organiser-section.png"});
    const themeToggle = page.locator("#theme-toggle");
    if (await themeToggle.isVisible()) {
      await themeToggle.click();
      await page.waitForFunction(() => document.documentElement.getAttribute("data-theme") === "dark");
      await page.waitForTimeout(250);
      await page.screenshot({path:"artifacts/mobile-390-organiser-dark.png",fullPage:false});
      await themeToggle.click();
      await page.waitForFunction(() => document.documentElement.getAttribute("data-theme") === "light");
    }
  }

  await page.locator("footer.site-footer").evaluate(node => node.scrollIntoView({ block: "start", behavior: "instant" }));
  await page.waitForFunction(() => document.querySelector(".site-header")?.classList.contains("is-footer-visible"));
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await page.waitForFunction(() => !document.querySelector(".site-header")?.classList.contains("is-footer-visible"));

  await page.screenshot({ path: `artifacts/${label}.png`, fullPage: true });
  assert.ok(metrics.faqAnswerFontSize >= (windowWidthForLabel(label) <= 760 ? 14 : 15), `${label}: FAQ answer text remains readable at the intended size`);
  assert.ok(metrics.faqBoldSubparts >= 20, `${label}: FAQ answer key points are emphasized`);
  await context.close();
}
async function inspectAdminPasswordRecovery() {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  page.on("pageerror", error => failures.push(`admin-recovery: JS error: ${error.message}`));
  await page.route("**/supabase-client.js*", route => route.fulfill({ status: 200, contentType: "text/javascript", body: "const session = { access_token: \"recovery-access\", user: { id: \"recovery-admin\", email: \"admin@example.com\" } };\nwindow.__passwordRecoverySmoke = { rpcCalls: [], tableQueries: 0, updatedPassword: null, signOutCalls: [] };\nexport const SUPABASE_URL = \"https://example.supabase.co\";\nexport const SUPABASE_PUBLISHABLE_KEY = \"test-publishable-key\";\nexport const raceSupabase = {\n  auth: {\n    getSession: async () => ({ data: { session }, error: null }),\n    onAuthStateChange: callback => {\n      callback(\"PASSWORD_RECOVERY\", session);\n      return { data: { subscription: { unsubscribe() {} } } };\n    },\n    updateUser: async ({ password }) => {\n      window.__passwordRecoverySmoke.updatedPassword = password;\n      return { data: { user: session.user }, error: null };\n    },\n    signOut: async options => {\n      window.__passwordRecoverySmoke.signOutCalls.push(options || null);\n      return { error: null };\n    }\n  },\n  rpc: async name => {\n    window.__passwordRecoverySmoke.rpcCalls.push(name);\n    return { data: true, error: null };\n  },\n  from: () => {\n    window.__passwordRecoverySmoke.tableQueries += 1;\n    throw new Error(\"Database queries must not run during password recovery.\");\n  }\n};" }));
  for (const modulePath of ["community-admin.js", "community-goal-admin.js", "admin-operations.js"]) {
    await page.route(`**/${modulePath}*`, route => route.fulfill({ status: 200, contentType: "text/javascript", body: "export {};" }));
  }
  const url = new URL("admin.html#access_token=recovery-access&refresh_token=recovery-refresh&expires_in=3600&token_type=bearer&type=recovery", base).toString();
  const response = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30000 });
  assert.ok(response && response.ok(), "admin-recovery: page response");
  await page.locator("#new-admin-password").waitFor({ state: "visible", timeout: 10000 });
  await page.waitForTimeout(150);
  await page.locator("#new-admin-password").fill("TuzlaRace2026!");
  await page.locator("#confirm-admin-password").fill("TuzlaRace2026!");
  const beforeSubmit = await page.evaluate(() => window.__passwordRecoverySmoke);
  assert.deepEqual(beforeSubmit.rpcCalls, [], "admin-recovery: password recovery must not call admin/dashboard RPCs");
  assert.equal(beforeSubmit.tableQueries, 0, "admin-recovery: password recovery must not load paginated dashboard tables");
  assert.equal(beforeSubmit.signOutCalls.length, 0, "admin-recovery: recovery session must stay active while entering the new password");
  await page.locator("#password-recovery-form button[type=submit]").click();
  await page.waitForFunction(() => window.__passwordRecoverySmoke?.updatedPassword === "TuzlaRace2026!", undefined, { timeout: 5000 });
  const afterSubmit = await page.evaluate(() => window.__passwordRecoverySmoke);
  assert.equal(afterSubmit.updatedPassword, "TuzlaRace2026!", "admin-recovery: new password is sent to Supabase Auth updateUser");
  assert.equal(afterSubmit.rpcCalls.length, 0, "admin-recovery: password update does not start admin data queries");
  assert.equal(afterSubmit.tableQueries, 0, "admin-recovery: no paginated database query runs while resetting password");
  assert.equal(afterSubmit.signOutCalls.length, 1, "admin-recovery: local recovery session is closed after successful update");
  assert.equal(await page.locator("#password-recovery-panel").evaluate(node => node.hidden), true, "admin-recovery: recovery panel closes after successful password update");
  assert.equal(await page.locator("#login-form").evaluate(node => node.hidden), false, "admin-recovery: login form returns after password update");
  assert.ok((await page.locator("#login-message").textContent()).includes("Lozinka je uspješno promijenjena"), "admin-recovery: success message is shown");
  await context.close();
}
async function inspectAdminMobile() {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const page = await context.newPage();
  page.on("pageerror", error => failures.push(`admin-mobile: JS error: ${error.message}`));
  const response = await page.goto(new URL("admin.html", base).toString(), { waitUntil: "domcontentloaded", timeout: 30000 });
  assert.ok(response && response.ok(), "admin-mobile: page response");
  await page.locator("#login-form").waitFor({ state: "visible", timeout: 10000 });
  const layout = await page.evaluate(() => ({
    width: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth,
    form: document.querySelector("#login-form").getBoundingClientRect().toJSON(),
    controls: [...document.querySelectorAll("#login-form input, #login-form button")].map(node => {
      const r = node.getBoundingClientRect();
      return { left:r.left, right:r.right, height:r.height, width:r.width };
    })
  }));
  assert.ok(layout.scrollWidth <= layout.width + 1, "admin-mobile: no page-level horizontal overflow");
  assert.ok(layout.form.left >= -1 && layout.form.right <= layout.width + 1, "admin-mobile: login panel fits the viewport");
  assert.ok(layout.controls.every(control => control.left >= -1 && control.right <= layout.width + 1), "admin-mobile: login controls fit the viewport");
  assert.ok(layout.controls.filter(control => control.height > 0).every(control => control.height >= 40), "admin-mobile: login controls have usable touch height");
  await page.locator("#admin-sidebar").waitFor({ state: "attached", timeout: 10000 });
  await page.evaluate(() => {
    document.querySelector("#login-panel").hidden = true;
    document.querySelector("#dashboard").hidden = false;
  });
  const sidebarToggle = page.locator(".admin-mobile-nav-toggle");
  assert.equal(await sidebarToggle.getAttribute("aria-expanded"), "false", "admin-mobile: module navigation starts compact");
  await sidebarToggle.click();
  assert.equal(await sidebarToggle.getAttribute("aria-expanded"), "true", "admin-mobile: module navigation opens on demand");
  const moduleSearch = page.locator("#admin-module-search");
  await moduleSearch.fill("aktivnosti");
  assert.equal(await page.locator('#admin-quick-nav a[href="#admin-activities"]').isVisible(), true, "admin-mobile: module search finds activity review");
  assert.equal(await page.locator('#admin-quick-nav a[href="#admin-participants"]').isVisible(), false, "admin-mobile: module search filters unrelated areas");
  await page.locator('#admin-quick-nav a[href="#admin-activities"]').click();
  assert.equal(await sidebarToggle.getAttribute("aria-expanded"), "false", "admin-mobile: selecting a module closes the navigation");
  await sidebarToggle.click();
  await moduleSearch.fill("");
  assert.equal(await page.locator('#admin-quick-nav a[href="#admin-participants"]').isVisible(), true, "admin-mobile: clearing the search restores all permitted modules");
  const dashboardLayout = await page.evaluate(() => ({
    width: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth,
    panels: ["#admin-analytics","#admin-checklist","#admin-participants","#admin-activities","#admin-messages","#admin-audit"]
      .map(selector => { const r=document.querySelector(selector).getBoundingClientRect(); return {left:r.left,right:r.right,width:r.width}; })
  }));
  assert.ok(dashboardLayout.scrollWidth <= dashboardLayout.width + 1, "admin-mobile: full dashboard has no horizontal overflow");
  assert.ok(dashboardLayout.panels.every(panel => panel.width > 0 && panel.left >= -1 && panel.right <= dashboardLayout.width + 1), "admin-mobile: all control centre panels fit the viewport");
  assert.ok(await page.locator(".admin-workspace .admin-sidebar").count() === 1, "admin-mobile: dashboard uses a single responsive workspace sidebar");
  assert.ok(await page.locator(".admin-content-column .stats-grid").count() === 1, "admin-mobile: dashboard metrics remain in the primary content column");
  await page.screenshot({ path: "artifacts/admin-mobile.png", fullPage: true });
  await context.close();
}

async function inspectAdminResponsiveWidths() {
  for (const width of [320, 360, 390, 430, 768, 1024, 1440]) {
    const mobile = width <= 760;
    const context = await browser.newContext({
      viewport: { width, height: 900 },
      isMobile: mobile,
      hasTouch: mobile,
      deviceScaleFactor: mobile ? 2 : 1
    });
    const page = await context.newPage();
    page.on("pageerror", error => failures.push(`admin-${width}: JS error: ${error.message}`));
    const response = await page.goto(new URL("admin.html", base).toString(), { waitUntil: "domcontentloaded", timeout: 30000 });
    assert.ok(response && response.ok(), `admin-${width}: page response`);
    await page.locator("#login-form").waitFor({ state: "visible", timeout: 10000 });
    await inspectAdminThemeSwitching(page,`admin-${mobile?"mobile":"desktop"}-${width}`);
    const login = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      scroll: document.documentElement.scrollWidth,
      panel: document.querySelector("#login-panel").getBoundingClientRect().toJSON(),
      controls: [...document.querySelectorAll("#login-form input, #login-form button")].map(el => {
        const r = el.getBoundingClientRect();
        return { left:r.left, right:r.right, height:r.height };
      })
    }));
    assert.ok(login.scroll <= login.viewport + 1, `admin-${width}: login page has no horizontal overflow`);
    assert.ok(login.panel.left >= -1 && login.panel.right <= login.viewport + 1, `admin-${width}: login panel fits viewport`);
    assert.ok(login.controls.every(c => c.left >= -1 && c.right <= login.viewport + 1), `admin-${width}: login controls fit viewport`);
    if (mobile) assert.ok(login.controls.filter(c => c.height > 0).every(c => c.height >= 40), `admin-${width}: controls are touch friendly`);

    await page.evaluate(() => {
      document.querySelector("#login-panel").hidden = true;
      document.querySelector("#dashboard").hidden = false;
    });
    await page.locator("#admin-sidebar").waitFor({ state: "attached", timeout: 10000 });
    await inspectAdminDashboardTheme(page,`admin-${width}`);
    const workspaceNav = await page.evaluate(() => ({
      sidebar: !!document.querySelector("#dashboard .admin-sidebar"),
      groups: document.querySelectorAll("#dashboard .admin-nav-group").length,
      links: document.querySelectorAll("#dashboard #admin-quick-nav a").length,
      content: !!document.querySelector("#dashboard .admin-content-column")
    }));
    assert.ok(workspaceNav.sidebar && workspaceNav.content && workspaceNav.groups >= 6 && workspaceNav.links >= 16, `admin-${width}: grouped admin workspace navigation is available: ${JSON.stringify(workspaceNav)}`);
    if (width <= 900) await page.locator(".admin-mobile-nav-toggle").click();
    const navLabelHealth = await page.evaluate(() => [...document.querySelectorAll("#admin-quick-nav a:not([hidden])")].map(link => {
      const label = link.querySelector(".admin-nav-label");
      const r = label?.getBoundingClientRect();
      const a = link.getBoundingClientRect();
      return { text:label?.textContent || "", present:!!label, visible:!!r && r.width > 0,
        fits:!!r && r.left >= a.left - 1 && r.right <= a.right + 1 && label.scrollWidth <= label.clientWidth + 1 };
    }));
    assert.ok(navLabelHealth.length >= 12 && navLabelHealth.every(item => item.present && item.visible && item.fits),
      `admin-${width}: every navigation label is readable and contained: ${JSON.stringify(navLabelHealth)}`);
    const dashboard = await page.evaluate(() => {
      const visiblePanels = [...document.querySelectorAll("#dashboard .data-panel")]
        .filter(el => !el.hidden && getComputedStyle(el).display !== "none");
      const outOfBounds = visiblePanels.filter(el => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && (r.left < -1 || r.right > document.documentElement.clientWidth + 1);
      }).map(el => el.id || el.className);
      return {
        viewport: document.documentElement.clientWidth,
        scroll: document.documentElement.scrollWidth,
        outOfBounds,
        inputs: [...document.querySelectorAll("#dashboard input:not([type=checkbox]), #dashboard select, #dashboard textarea")]
          .filter(el => !el.closest("[hidden]") && getComputedStyle(el).display !== "none")
          .map(el => { const r=el.getBoundingClientRect(); return {left:r.left,right:r.right}; })
      };
    });
    assert.ok(dashboard.scroll <= dashboard.viewport + 1, `admin-${width}: dashboard has no page-level horizontal overflow`);
    assert.deepEqual(dashboard.outOfBounds, [], `admin-${width}: visible dashboard panels stay within viewport`);
    assert.ok(dashboard.inputs.every(c => c.left >= -1 && c.right <= dashboard.viewport + 1), `admin-${width}: visible form controls stay within viewport`);
    await context.close();
  }
}

async function inspectAuxiliary(route, selector) {
  const context = await browser.newContext({ viewport: { width: 1365, height: 900 } });
  const page = await context.newPage();
  page.on("pageerror", error => failures.push(`${route}: JS error: ${error.message}`));
  page.on("response", response => {
    if (response.url().startsWith(base) && response.status() >= 400) {
      failures.push(`${route}: HTTP ${response.status()} ${response.url()}`);
    }
  });
  const response = await page.goto(new URL(route, base).toString(), { waitUntil: "domcontentloaded", timeout: 30000 });
  assert.ok(response && response.ok(), `${route}: page response`);
  await page.locator(selector).waitFor({ state: "attached", timeout: 10000 });
  await page.waitForTimeout(500);
  assert.equal(await page.locator(selector).count(), 1, `${route}: expected primary form`);
  if (route === "medal.html") {
    await page.waitForFunction(() => typeof window.QRCode === "function" && !!window.QRCode.CorrectLevel, undefined, { timeout: 15000 });
    assert.equal(await page.locator("#medal-qr-block").count(), 1, "medal: QR display area is available");
    assert.equal(await page.locator("#download-finisher-card").count(), 1, "medal: finisher card download is available");
    const qrDataUrl = await page.evaluate(() => { const host = document.createElement("div"); document.body.append(host); new window.QRCode(host, { text: "https://example.com/verify?id=sample", width: 128, height: 128, correctLevel: window.QRCode.CorrectLevel.M }); const canvas = host.querySelector("canvas"); const data = canvas ? canvas.toDataURL("image/png") : ""; host.remove(); return data; });
    assert.ok(qrDataUrl.startsWith("data:image/png;base64,"), "medal: local QR generator creates a PNG data URL");
  }
  if (route.startsWith("verify.html")) {
    await page.waitForFunction(() => document.querySelector("#verification-title")?.textContent.includes("Priznanje nije važeće"), undefined, { timeout: 15000 });
  }
  if (route === "admin.html") {
    assert.equal(await page.locator("#contact-messages-body").count(), 1, "admin: private contact inbox is available");
    assert.equal(await page.locator("#forgot-password-button").count(), 1, "admin: password recovery is available");
    assert.equal(await page.locator("#toggle-password").count(), 1, "admin: mobile password visibility toggle is available");
    assert.equal(await page.locator("#clear-contact-messages").count(), 1, "admin: bulk contact deletion control is available");
    assert.equal(await page.locator("#stat-clubs").count(), 1, "admin: club statistics are available");
    assert.equal(await page.locator("#admin-analytics").count(), 1, "admin: analytics workspace is available");
    assert.equal(await page.locator("#admin-checklist").count(), 1, "admin: shared event checklist is available");
    assert.equal(await page.locator("#admin-audit").count(), 1, "admin: audit history panel is available");
    assert.equal(await page.locator("#participant-detail-dialog").count(), 1, "admin: participant detail dialog is available");
    assert.equal(await page.locator("#export-full-report").count(), 1, "admin: consolidated event report export is available");
    assert.equal(await page.locator("#participants-pagination").count(), 1, "admin: participant pagination is available");
    assert.equal(await page.locator("#participant-date-from").count(), 1, "admin: registration start-date filter is available");
    assert.equal(await page.locator("#participant-date-to").count(), 1, "admin: registration end-date filter is available");
    assert.equal(await page.locator("#admin-last-updated").count(), 1, "admin: last data refresh indicator is available");
    assert.equal(await page.locator("#admin-theme-toggle").count(), 1, "admin: persistent dark theme control is available");
    assert.equal(await page.locator("#stat-total-activities").count(), 1, "admin: total activity metric is available");
    assert.equal(await page.locator("#stat-approved-activities").count(), 1, "admin: approved activity metric is available");
    assert.equal(await page.locator("#stat-problem-reports").count(), 1, "admin: problem report metric is available");
    await page.locator("#admin-theme-toggle").click();
    assert.equal(await page.locator("html").getAttribute("data-admin-theme"), "dark", "admin: dark theme can be enabled");
  }
  await context.close();
}

try {
  // Exercise the public homepage first so a separate admin-only regression cannot
  // prevent desktop, tablet and mobile participant-facing checks from running.
  const viewportChecks = [
    ["mobile-390", { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }],
    ["desktop", { viewport: { width: 1440, height: 1000 } }],
    ["desktop-compact", { viewport: { width: 1024, height: 900 } }],
    ["desktop-tablet", { viewport: { width: 820, height: 900 } }],
    ["mobile-iphone", { ...devices["iPhone 13"] }],
    ...[320, 360, 430, 760].map(width => [`mobile-${width}`, { viewport: { width, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }])
  ];
  for (const [label, settings] of viewportChecks) {
    try {
      await inspect(label, settings);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      failures.push(`${label}: ${message}`);
      console.error(`CONTINUING AFTER ${label} FAILURE: ${message}`);
    }
  }
  await inspectAuxiliary("admin.html", "#login-form");
  await inspectAdminPasswordRecovery();
  console.log("PASS: password recovery is isolated from admin pagination and updates the password.");
  await inspectAdminMobile();
  console.log("PASS: admin login page, module loading and mobile layout checks.");
  await inspectAdminResponsiveWidths();
  console.log("PASS: admin login and dashboard responsive checks at 320–1440px.");
  await inspectAuxiliary("medal.html", "#medal-form");
  await inspectAuxiliary("verify.html?id=00000000-0000-4000-8000-000000000000", "#verification-status");
  await inspectAuxiliary("reset-password.html", "#reset-form");
  if (failures.length) throw new Error(failures.join("\\n"));
  console.log("PASS: desktop/mobile smoke checks; no broken anchors, duplicate IDs, local asset errors, or horizontal overflow.");
} finally {
  await browser.close();
}
