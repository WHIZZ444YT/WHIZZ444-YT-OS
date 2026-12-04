import { RESUME, readProgress } from './academy-dashboard.mjs';
import { openLearningRecords } from './learning-records.mjs';
import { HOME_ID, HOME_KIND, homeSettings, kinds, moveItem, pinDestination, quickActions, validCatalog,
  widgets, workspaceEntries } from './account-home-model.mjs';

const make = (tag,text) => {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  return node;
};
const link = (title,href) => Object.assign(make('a',title),{href});
const card = title => {
  const section = make('section');
  section.className = 'account-home-card';
  section.append(make('h3',title));
  return section;
};
let publicCatalog;
function loadCatalog() {
  publicCatalog ||= fetch('/account/workspace-catalog.json').then(async response => {
    if (!response.ok) throw new Error('Workspace destination catalog unavailable');
    return validCatalog(await response.json());
  }).catch(error => { publicCatalog = null; throw error; });
  return publicCatalog;
}

export function personalWorkspace({ owner, token, active, icon }) {
  const overview = make('div'), watchlists = make('div');
  overview.className = watchlists.className = 'account-home';
  watchlists.id = 'account-private-bookmarks';
  let db, stored, request, issue = '', status = '', loading = true, ready = false, progressMissing = false;
  let settings = homeSettings(), catalog = new Map(), cloud = {}, records = {}, progress = [], resume;
  let disposed = false, loadingPromise, mutation, saving = false, conflict, selecting = '';
  let pinCategory = 'lesson', selected = '';
  const current = () => !disposed && active();
  const persistKey = 'fios.account.home.pending.v1.'+owner;
  function recover(value) {
    try {
      if (value) sessionStorage.setItem(persistKey,JSON.stringify(value));
      else sessionStorage.removeItem(persistKey);
    } catch { /* The current in-memory proposal remains available. */ }
  }

  function button(text, action, key, disabled = false) {
    const control = make('button',text);
    control.className = 'account-secondary-button';
    control.type = 'button';
    control.disabled = disabled;
    if (key) control.dataset.workspaceFocus = key;
    control.addEventListener('click',action);
    return control;
  }

  function displayList(rows, fallback) {
    if (!rows.length) return make('p',fallback);
    const list = make('ul');
    for (const row of rows.slice(0,5)) {
      const li = make('li');
      li.append(row.href ? link(row.title,row.href) : make('span',row.title));
      if (row.extra) li.append(make('span',' · '+row.extra));
      list.append(li);
    }
    return list;
  }

  function makeStatus() {
    const feedback = make('p',issue || status || (loading ? 'Loading your workspace…' : 'Pins and layout are stored on this device.'));
    feedback.setAttribute('role','status');
    const controls = make('div');
    controls.className = 'account-home-controls';
    if (conflict) {
      controls.append(button('Use saved version',useSaved,'use-saved'));
      controls.append(button('Apply my changes',applyConflict,'apply-changes'));
    } else if (issue || progressMissing) {
      controls.append(button(mutation ? 'Retry saving' : 'Retry loading',
        () => mutation ? write() : load(), 'retry', saving || loading));
    }
    return [feedback,controls];
  }

  function pinnedList(pinned, editing) {
    if (!pinned.length) return make('p','No private pins yet.');
    const list = make('ol');
    pinned.forEach((item,index) => {
      const row = make('li');
      row.append(item.missing ? make('span',item.title) : link(item.title,item.href));
      if (editing) {
        const controls = make('div');
        controls.className = 'account-home-controls';
        for (const [title,direction] of [['Move up',-1],['Move down',1]]) {
          const b = button(title,()=>{
            selecting = 'pin-'+item.id+':'+direction;
            submit({...settings,pins:moveItem(settings.pins,index,direction)});
          },'pin-'+item.id+':'+direction, blocked() || index+direction<0 || index+direction>=pinned.length);
          b.setAttribute('aria-label',title+' '+item.title);
          controls.append(b);
        }
        const remove = button('Remove pin',()=>{
          selecting = 'destinations';
          submit({...settings,pins:settings.pins.filter(pin=>pin.id!==item.id)});
        },'remove-'+item.id,blocked());
        remove.setAttribute('aria-label','Remove pin '+item.title);
        controls.append(remove);
        row.append(controls);
      }
      list.append(row);
    });
    return list;
  }

  function bookmarks(state) {
    const pins = card('Private bookmarks');
    pins.append(make('p','Only this account can see the pins saved on this device. Removing a pin keeps the original record.'));
    pins.append(link('Open public bookmark examples','/ict-futures/bookmarks/'));
    const types = {lesson:'Lessons',concept:'Concepts',playbook:'Playbooks',video:'Videos',practice:'Practice',
      assignment:'Assignments',assessment:'Assessments',note:'My notes',entry:'My learning journal',trade:'My trades',
      watchlist:'My watchlists',research:'My research',destination:'Quick actions'};
    const categories = make('select');
    categories.id = 'workspace-destination-type';
    categories.dataset.workspaceFocus = 'pin-category';
    const candidates = [...state.destinations.values()];
    for (const [key,title] of Object.entries(types)) {
      if (candidates.some(item=>item.id.startsWith(key+':'))) categories.add(new Option(title,key));
    }
    if (![...categories.options].some(option=>option.value===pinCategory)) pinCategory = categories.options[0]?.value || '';
    categories.value = pinCategory;
    categories.addEventListener('change',()=>{
      pinCategory = categories.value;
      selected = '';
      selecting = 'pin-category';
      paint();
    });
    const categoryLabel = make('label','Destination type');
    categoryLabel.htmlFor = categories.id;
    const choices = make('select');
    choices.id = 'workspace-destination';
    choices.dataset.workspaceFocus = 'destinations';
    for (const item of candidates.filter(item=>item.id.startsWith(pinCategory+':')).sort((a,b)=>a.title.localeCompare(b.title))) {
      const optionTitle = item.at ? item.title+' · '+item.at.slice(0,10) : item.title;
      choices.add(new Option(optionTitle,item.id));
    }
    if ([...choices.options].some(option=>option.value===selected)) choices.value = selected;
    choices.addEventListener('change',()=>{selected = choices.value;});
    const destinationLabel = make('label','Destination');
    destinationLabel.htmlFor = choices.id;
    const field = (label,select) => {
      const group = make('div');
      group.className = 'account-home-field';
      group.append(label,select);
      return group;
    };
    const controls = make('div');
    controls.className = 'account-home-controls';
    controls.append(field(categoryLabel,categories),field(destinationLabel,choices),button('Pin destination',()=>{
      selected = choices.value;
      selecting = 'add-pin';
      const next = pinDestination(settings,state.destinations.get(selected));
      if (next===settings) {
        status = settings.pins.some(pin=>pin.id===selected) ? 'This destination is already pinned.' : 'Remove a pin before adding another.';
        paint();
      } else submit(next);
    },'add-pin',blocked() || !choices.options.length));
    pins.append(controls,...makeStatus(),pinnedList(state.pinned,true));
    return pins;
  }

  function organizer() {
    const frame = card('Widget organizer');
    const details = make('details');
    details.open = overview.querySelector('[data-workspace-organizer]')?.open || !!selecting?.startsWith('widget-');
    details.dataset.workspaceOrganizer = '';
    details.append(make('summary','Choose and reorder dashboard sections'));
    const list = make('ol');
    settings.order.forEach((key,index)=>{
      const row = make('li');
      const controls = make('div');
      controls.className = 'account-home-controls';
      const name = widgets[key][0];
      const checkbox = make('input');
      checkbox.type = 'checkbox';
      checkbox.checked = !settings.hidden.includes(key);
      checkbox.disabled = blocked();
      checkbox.dataset.workspaceFocus = 'widget-'+key;
      checkbox.addEventListener('change',()=>{
        selecting = 'widget-'+key;
        submit({...settings,hidden:checkbox.checked ? settings.hidden.filter(id=>id!==key) : [...settings.hidden,key]});
      });
      const label = make('label');
      label.append(checkbox,make('span',name));
      controls.append(label);
      for (const [nameOfButton,direction] of [['Move up',-1],['Move down',1]]) {
        const b = button(nameOfButton,()=>{
          selecting = 'widget-'+key+':'+direction;
          submit({...settings,order:moveItem(settings.order,index,direction)});
        },'widget-'+key+':'+direction,blocked() || index+direction<0 || index+direction>=settings.order.length);
        b.setAttribute('aria-label',nameOfButton+' '+name);
        controls.append(b);
      }
      row.append(controls);
      list.append(row);
    });
    details.append(list);
    frame.append(details,...makeStatus());
    return frame;
  }

  function paint() {
    if (!current()) return;
    const focused = document.activeElement;
    const scope = watchlists.contains(focused) ? watchlists : overview;
    const focusKey = selecting || focused?.dataset?.workspaceFocus;
    const state = workspaceEntries(catalog,settings,records,progress,resume,cloud);
    const pins = card('Pinned actions');
    pins.append(pinnedList(state.pinned,false));
    const actions = make('nav');
    actions.setAttribute('aria-label','Personal workspace quick actions');
    const resumeLink = link('Resume lesson',state.continueTo?.href || '/academy/');
    resumeLink.className = 'account-primary-button';
    if (icon) {
      const graphic = make('span');
      graphic.innerHTML = icon('book-open-check');
      resumeLink.prepend(graphic);
    }
    actions.append(resumeLink,...quickActions.map(([title,href])=>link(title,href)));
    pins.append(actions);
    const sections = make('div');
    sections.className = 'account-home-widgets';
    for (const key of settings.order.filter(key=>!settings.hidden.includes(key))) {
      const [title,href] = widgets[key];
      const widget = card(title);
      const rows = state.sections[key];
      const unloaded = loading || issue && !db;
      widget.append(displayList(rows, unloaded ? 'Workspace records unavailable while loading.' :
        progressMissing && ['resume','lessons'].includes(key) ? 'Lesson progress is unavailable.' :
        key==='resume' ? 'Choose a lesson to get started.' : 'Nothing saved here yet.'));
      widget.append(link('Open '+title.toLowerCase(),href));
      sections.append(widget);
    }
    overview.replaceChildren(pins,sections,organizer());
    watchlists.replaceChildren(bookmarks(state));
    if (focusKey) {
      const controls = [...scope.querySelectorAll('[data-workspace-focus]')];
      const match = controls.find(control=>control.dataset.workspaceFocus===focusKey && !control.disabled);
      const base = focusKey.replace(/:-?1$/,'');
      (match || controls.find(control=>control.dataset.workspaceFocus.startsWith(base) && !control.disabled))?.focus();
    }
    selecting = '';
  }

  const blocked = () => loading || !ready || saving || Boolean(mutation);
  function submit(value) {
    if (blocked()) return;
    mutation = {id:HOME_ID,kind:HOME_KIND,revision:stored?.revision ?? 0,opId:crypto.randomUUID(),value:homeSettings(value)};
    recover(mutation);
    void write();
  }

  async function write() {
    if (!current() || !db || !mutation || saving) return;
    saving = true;
    issue = '';
    status = 'Saving on this device…';
    for (const panel of [overview,watchlists]) {
      const feedback = panel.querySelector('[role="status"]');
      if (feedback) feedback.textContent = status;
    }
    try {
      const outcome = await db.save(mutation);
      if (!current()) return;
      if (outcome.status === 'conflict') {
        conflict = outcome.current || {};
        issue = 'Pins or widget layout changed in another tab. Choose the saved version or apply your proposed layout.';
      } else {
        stored = outcome.record;
        settings = homeSettings(stored.value);
        mutation = null;
        recover(null);
        status = 'Saved on this device.';
      }
    } catch {
      if (current()) issue = 'The device save failed. Retry to keep the pending change.';
    } finally {
      saving = false;
      paint();
    }
  }

  function useSaved() {
    stored = conflict;
    settings = homeSettings(stored.value);
    conflict = mutation = null;
    recover(null);
    issue = '';
    status = 'Using the saved version on this device.';
    paint();
  }
  function applyConflict() {
    stored = conflict;
    conflict = null;
    mutation = {...mutation,revision:stored?.revision ?? 0,opId:crypto.randomUUID()};
    recover(mutation);
    void write();
  }

  function load() {
    if (!current() || loadingPromise || saving || mutation) return loadingPromise;
    loadingPromise = read().finally(()=>{loadingPromise=null;});
    return loadingPromise;
  }
  async function read() {
    loading = true;
    issue = '';
    paint();
    try {
      request = new AbortController();
      const signal = AbortSignal.any([request.signal,AbortSignal.timeout(8000)]);
      if (!db) {
        const opened = await openLearningRecords(owner);
        if (!current()) { opened.close(); return; }
        db = opened;
      }
      const names = Object.entries(kinds);
      const [nextCatalog,nextStored,nextResume,nextProgress,data] = await Promise.all([
        loadCatalog(),db.get(HOME_ID),db.get(RESUME),
        readProgress(owner,token(),signal,db).catch(()=>null),
        db.listKinds(names.map(([,kind])=>kind)),
      ]);
      if (!current()) return;
      catalog = nextCatalog;
      stored = nextStored?.kind===HOME_KIND && !nextStored.tombstone ? nextStored : null;
      settings = homeSettings(stored?.value);
      resume = nextResume?.kind==='resume' && !nextResume.tombstone ? nextResume.value : null;
      records = Object.fromEntries(names.map(([name,kind])=>[name,data.get(kind)]));
      progressMissing = !Array.isArray(nextProgress);
      progress = progressMissing ? [] : nextProgress;
      ready = true;
      try {
        const saved = JSON.parse(sessionStorage.getItem(persistKey));
        if (saved?.id===HOME_ID && saved.kind===HOME_KIND && Number.isInteger(saved.revision) && saved.revision>=0 &&
            /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(saved.opId) && saved.value) {
          if (stored?.opId===saved.opId) recover(null);
          else {
            mutation = {...saved,value:homeSettings(saved.value)};
            issue = 'A device change is pending. Retry saving to review it.';
          }
        }
      } catch { /* Ignore unreadable tab state. */ }
    } catch {
      if (current()) issue = 'Could not load personal workspace records. Retry to recover the saved view.';
    } finally {
      loading = false;
      paint();
    }
  }
  const visible = () => { if (!document.hidden) void load(); };
  const restored = event => { if (event.persisted) void load(); };
  document.addEventListener('visibilitychange',visible);
  window.addEventListener('pageshow',restored);
  void load();
  return { overview,watchlists,update(next){cloud=next;paint();},dispose(){
    disposed = true;
    request?.abort();
    db?.close();
    overview.replaceChildren();
    watchlists.replaceChildren();
    document.removeEventListener('visibilitychange',visible);
    window.removeEventListener('pageshow',restored);
  }};
}
