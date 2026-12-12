import {routes, journey} from './map-data.js?v=1';
import {style} from './map-style.js?v=1';

const $ = selector => document.querySelector(selector);
const esc = value => String(value ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const params = new URLSearchParams(location.search);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const desktop = matchMedia('(min-width:850px), (min-width:600px) and (max-height:500px)');
const categories = {all:'전체', breakfast:'아침', lunch:'점심', dinner:'저녁', takeaway:'간식·포장', drinks:'한잔'};
const icons = {
  food: '<path d="M4 3v5a3 3 0 0 0 6 0V3M7 3v18M19 3c-3 1-4 6-4 10h4m0-10v18"/>',
  stay: '<path d="M3 19V6m18 13v-7a2 2 0 0 0-2-2h-7v5M3 15h18"/><circle cx="7.5" cy="10" r="2"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  arrow: '<path d="M4 12h16m-6-6 6 6-6 6"/>'
};
const icon = key => `<svg aria-hidden="true" viewBox="0 0 24 24">${icons[key]}</svg>`;
const google = (p, from) => 'https://www.google.com/maps/dir/?api=1&destination=' +
  encodeURIComponent(p.query) + (from ? '&origin=' + encodeURIComponent(from.query) : '');
const link = (to, text, cls = '') => `<a class="${cls}" target="_blank" rel="noopener noreferrer" href="${esc(to)}">${text} ↗</a>`;
const distance = (p, q) => {
  const m = Math.hypot((p.coords[0]-q.coords[0])*92300, (p.coords[1]-q.coords[1])*111200);
  return m < 1000 ? Math.round(m/10)*10 + 'm' : (m/1000).toFixed(1) + 'km';
};

let data, trip, map, mode = 'route', day, option = 'a', meal = 'all';
let points, selected = -1, expanded = false, tilted = true, pins = [], userPin, timer;
function toast(message) {
  $('#toast').textContent = message;
  $('#toast').hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => $('#toast').hidden = true, 3500);
}

function choices() {
  const buttons = mode === 'route' ? data.summaryCalendar.map((x,i) =>
    `<button data-day="${i}" aria-pressed="${day===i}"><small>${x.day}요일</small>12.${x.date.slice(-2)}</button>`)
    : mode === 'food' ? Object.entries(categories).map(([key,name]) =>
      `<button data-meal="${key}" aria-pressed="${meal===key}">${name}</button>`) : [];
  $('#choices').innerHTML = buttons.join('');
  const current = $('#choices [aria-pressed=true]');
  if (current) $('#choices').scrollLeft = current.offsetLeft - ($('#choices').clientWidth - current.offsetWidth)/2;
  document.querySelectorAll('nav button').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === mode));
}

function detail(p) {
  const previous = mode === 'route' && points[selected-1];
  const nearby = mode==='food' ? points.map((other,i) =>
    i!==selected && other.id===p.id ? `<button data-index="${i}">${esc(other.name)}</button>` : '').join('') : '';
  const meta = [p.time, p.category, p.inside && '호텔 건물 기준'].filter(Boolean).join(' · ');
  const name = p.meal ? p.name : p.label;
  const notes = [p.routeNote, p.note, p.meal && [p.walk,p.price,p.hours].filter(Boolean).join(' · ')].filter(Boolean);
  $('#summary').innerHTML = `<div class="heading"><div>
    <small>${selected+1} / ${points.length}　${esc(meta)}</small>
    <h2>${esc(name)}</h2></div><button class="icon" data-action="close" aria-label="목록으로">${icon('close')}</button></div>`;
  $('#content').innerHTML = `<div class="detail">
    ${!p.meal ? `<strong>${esc(p.name)}</strong>` : ''}
    ${notes.map(note=>`<p>${esc(note)}</p>`).join('')}
    ${previous ? `<p>${esc(previous.label)}에서 직선 약 ${distance(previous,p)}</p>` : ''}
    ${nearby ? `<div class="inside">같은 건물 ${nearby}</div>` : ''}
    </div>
    <div class="actions">${link(google(p), '길찾기', 'primary')}
      ${previous ? link(google(p,previous),'이전 장소에서') : link('https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(p.query),'Google 지도')}
      <button data-action="prev" aria-label="이전 장소" ${selected===0?'disabled':''}>‹</button>
      <button data-action="next" aria-label="다음 장소" ${selected===points.length-1?'disabled':''}>›</button>
    </div>`;
}

function sheet() {
  const route = mode === 'route';
  const {title,options} = routes[day];
  const heading = route ? title : mode === 'stay' ? '이번 여행의 숙소' : '맛집과 바';
  $('#sheet').classList.toggle('open', expanded && selected < 0);
  $('#sheet').classList.toggle('selected', selected >= 0);
  if (selected >= 0) {
    detail(points[selected]);
  } else {
    $('#summary').innerHTML = `<div class="heading">
      <div><small>${route ? 'DAY '+(day+1)+'　·　12월 '+data.schedule[day].date.slice(-2)+'일' : 'SYDNEY'}　·　${points.length}${route?'개 일정':'곳'}</small>
      <h2>${esc(heading)}</h2></div>
      <button data-action="expand" aria-expanded="${expanded}">${expanded ? '접기 ↓' : '목록 ↑'}</button></div>
      ${route && options ? `<div class="alternates">${options.map((s,i)=>`<button data-option="${i?'b':'a'}" aria-pressed="${option===(i?'b':'a')}">${s}</button>`).join('')}</div>` : ''}`;
    $('#content').innerHTML = `<div class="stops">${points.map((p,i) => `
      <button data-index="${i}"><span class="badge ${mode}">${route ? i+1 : icon(mode)}</span>
        <span class="stop-title"><small>${esc(p.time || p.category || p.note)}${route && i ? `<em> · 직선 ${distance(points[i-1],p)}</em>` : ''}</small>
        <b>${esc(p.label)}</b><span>${esc(p.name)}</span></span>${icon('arrow')}</button>`).join('')}</div>
      <p class="hint">${route ? '점선은 방문 순서예요. 장소를 눌러 실제 경로를 확인하세요.' : '핀은 건물·구역 기준이에요. 장소를 누르면 상세 정보가 열려요.'}</p>`;
  }
  $('#content').scrollTop = 0;
}

function setRoute() {
  map.getSource('stops')?.setData({type:'FeatureCollection',features:mode === 'route' ? [{
    type:'Feature',properties:{},geometry:{type:'LineString',coordinates:points.map(p=>p.coords)}
  }] : []});
}

// Keep every stop reachable in the list even when several pins occupy the same block.
function arrange() {
  const placed = [], labels = [];
  const {clientWidth:w,clientHeight:h} = $('#map');
  const order = pins.slice().sort((a,b) => Number(b.index===selected)-Number(a.index===selected));
  for (const p of order) {
    const {x,y} = map.project(p.coords);
    const overlap = placed.find(q => Math.abs(q.x-x)<35 && Math.abs(q.y-y)<37);
    const hidden = x < -20 || x > w+20 || y < -20 || y > h+20 || !!overlap;
    p.el.hidden = hidden;
    if (overlap) overlap.count++;
    if (!hidden) placed.push({x,y,p,count:p.total});
  }
  for (const {x,y,p,count} of placed) {
    const extra = count>1 && selected<0 ? '+'+(count-1) : '';
    if (p.el.dataset.extra!==extra) p.el.dataset.extra=extra;
    const width = p.width;
    const left = Math.min(w-width-6, Math.max(6, x-width/2));
    const top = [y+21, y-43].find(t =>
      t<h-30 && t>(mode==='stay'?0:66) &&
      !placed.some(q => q.p!==p && q.x>left-18 && q.x<left+width+18 && q.y>t-18 && q.y<t+39) &&
      !labels.some(q => Math.abs(q.top-t)<25 && q.left<left+width+5 && q.right>left-5));
    p.tag.hidden = top===undefined;
    if (top!==undefined) {
      p.tag.style.left = (left-x+21)+'px';
      p.tag.style.top = (top-y+21)+'px';
      labels.push({top,left,right:left+width});
    }
  }
}

function markers() {
  for (const p of pins) p.marker.remove();
  pins = [];
  points.forEach(({label,coords,id},index) => {
    // Repeated stops (including a return to the hotel) share one marker.
    if (index!==selected && (points[selected]?.id===id || pins.some(p=>p.id===id))) return;
    const el = document.createElement('button');
    el.className = 'pin '+mode+(index===selected ? ' active' : '');
    el.setAttribute('aria-label', label);
    el.innerHTML = `<span class="badge">${mode==='route' ? index+1 : icon(mode)}</span><span class="tag">${esc(label)}</span>`;
    el.onclick = e => { e.stopPropagation(); select(index); };
    const marker = new maplibregl.Marker({element:el, subpixelPositioning:true}).setLngLat(coords).addTo(map);
    const tag = el.lastElementChild;
    const total = mode==='food' ? points.filter(p=>p.id===id).length : 1;
    pins.push({el, marker, index, coords, id, tag, total, width:tag.offsetWidth});
  });
  arrange();
}

function frame() {
  if (!map) return;
  map.resize();
  const motion = {duration: reduced.matches ? 0 : 480, pitch: tilted ? 48 : 0, bearing:0};
  if (selected>=0) {
    map.easeTo({...motion, center:points[selected].coords, zoom:16.6});
    return;
  }
  // The Echo Point café is 80 km away. Keep city venues legible until it is selected.
  const coords = points.filter(p=>mode!=='food' || p.id!=='milk').map(p=>p.coords);
  const bounds = coords.reduce((b,c)=>b.extend(c),new maplibregl.LngLatBounds());
  const {clientWidth:w,clientHeight:h} = $('#map');
  const pad = Math.min(w/5, h/5, 62);
  const camera = map.cameraForBounds(bounds, {padding: {
    top:Math.min(h*.32, mode==='stay'?50:100), bottom:Math.min(h*.27,82), left:pad*.74, right:pad
  },maxZoom:16});
  if (!camera) return;
  // Orient the long diagonal of Blackwattle Bay along the phone's taller axis.
  if (mode==='route' && day===1 && option==='a' && tilted && w<460 && h>388) {
    map.easeTo({...motion, bearing:24, center:[151.197,-33.87035], zoom:h<470 ? 14.01 : 14.12});
  } else {
    map.easeTo({...motion, center:camera.center, zoom:camera.zoom - (tilted ? .13 : 0)});
  }
}

function select(index) {
  selected = index;
  expanded = false;
  sheet();
  if (map) { markers(); frame(); }
}

function refresh(focus = -1) {
  points = mode==='route' ? trip.itinerary(day,option) : mode==='stay' ? trip.stays :
    trip.food.filter(p=>meal==='all'||p.meal===meal);
  choices();
  if (map) setRoute();
  select(focus);
}

function locate() {
  if (!navigator.geolocation) return toast('이 브라우저에서 위치를 사용할 수 없어요.');
  $('#locate').disabled = true;
  navigator.geolocation.getCurrentPosition(({coords}) => {
    $('#locate').disabled = false;
    const here = [coords.longitude, coords.latitude];
    userPin ??= new maplibregl.Marker({color:'#186aff'});
    userPin.setLngLat(here).addTo(map);
    map.easeTo({center:here,zoom:16,duration:reduced.matches?0:500});
  }, () => {
    $('#locate').disabled = false;
    toast('현재 위치를 찾지 못했어요. 브라우저 위치 권한을 확인해 주세요.');
  }, {timeout:10000,maximumAge:30000});
}

document.addEventListener('click', e => {
  const button = e.target.closest('button');
  if (!button || !trip) return;
  const d = button.dataset;
  if (d.mode) { mode=d.mode; refresh(); }
  if (d.day) { day=Number(d.day); option='a'; refresh(); }
  if (d.meal) { meal=d.meal; refresh(); }
  if (d.option) { option=d.option; refresh(); }
  if (d.index) select(Number(d.index));
  if (d.action==='expand') { expanded=!expanded; sheet(); frame(); }
  if (d.action==='close' || button.id==='fit') select(-1);
  if (d.action==='next') select(selected+1);
  if (d.action==='prev') select(selected-1);
  if (button.id==='locate') locate();
  if (button.id==='tilt') {
    tilted=!tilted;
    map.easeTo({pitch:tilted ? 48 : 0, duration:reduced.matches?0:400});
  }
});

function initMap() {
  const notice = $('#notice');
  try {
    map = new maplibregl.Map({
      container:'map', style, center:[151.205,-33.869], zoom:14, pitch:48,
      maxPitch:70, maxZoom:19, attributionControl:{compact:true}, renderWorldCopies:false
    });
  } catch {
    $('#tools').hidden = true;
    notice.textContent = '3D 지도를 열 수 없어요. 아래 목록에서 장소와 길찾기를 확인하세요.';
    expanded = true;
    sheet();
    return;
  }
  map.on('load', setRoute);
  map.on('sourcedata', e => {
    if (e.sourceId==='city' && e.tile?.state==='loaded') notice.hidden=true;
  });
  map.on('error', e => {
    if (e.sourceId==='city' || !notice.hidden) notice.textContent='지도 연결을 확인해 주세요. 장소 목록과 길찾기는 계속 쓸 수 있어요.';
  });
  map.on('move', arrange);
  map.on('pitchend', () => {
    tilted = map.getPitch() > 5;
    $('#tilt').textContent = tilted ? '2D' : '3D';
    $('#tilt').setAttribute('aria-label', tilted ? '평면 지도로 전환' : '입체 지도로 전환');
    if (map.getLayer('skyline')) map.setLayoutProperty('skyline','visibility',tilted?'visible':'none');
  });
  map.on('click', () => { if (expanded) {expanded=false; sheet(); frame();} });
  new ResizeObserver(() => map.resize()).observe($('#map'));
  window.addEventListener('orientationchange', () => setTimeout(frame,350));
  desktop.addEventListener('change',frame);
  markers();
  frame();
}

async function start() {
  const response = await fetch('trip-data.json?v=20261212-map',{cache:'no-store'});
  if (!response.ok) throw new Error('Trip data unavailable');
  data = await response.json();
  trip = journey(data);
  const today = new Intl.DateTimeFormat('sv-SE',{timeZone:'Australia/Sydney'}).format(new Date());
  const current = data.schedule.findIndex(x=>x.date===today);
  day = routes[Number(params.get('day'))-1] ? Number(params.get('day'))-1 : current>=0 ? current : 1;
  const food = trip.food.findIndex(p=>p.name===params.get('food'));
  if (food>=0) {
    mode='food';
    $('#back').href='./#restaurants';
  } else if (params.has('day')) $('#back').href='./#schedule';
  refresh(food);
  initMap();
}
start().catch(error=>{
  console.error(error);
  $('#notice').textContent='여행 정보를 불러오지 못했어요. 연결을 확인하고 새로고침해 주세요.';
  $('#tools').hidden=true;
});
