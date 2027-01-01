const $=id=>document.getElementById(id),{sin,cos}=Math,T=2*Math.PI
let intro=true
const A=$('atlas'),D=$('plane'),ctx=D.getContext('2d'),slider=$('years'),milestones=[{"date": "1980年代", "speed": "—", "mins": 899, "saved": 0, "rate": 0, "stage": "普速时代·特快列车"}, {"date": "2004年4月", "speed": "—", "mins": 718, "saved": 181, "rate": 20.1, "stage": "第五次大提速"}, {"date": "2007年4月", "speed": "部分路段200", "mins": 599, "saved": 300, "rate": 33.4, "stage": "第六次大提速"}, {"date": "2011年前", "speed": 250, "mins": 594, "saved": 305, "rate": 33.9, "stage": "高铁开通前夕·既有线最快"}, {"date": "2011年6月30日", "speed": 300, "mins": 288, "saved": 611, "rate": 68.0, "stage": "京沪高铁开通·300km/h等级"}, {"date": "2017年9月21日", "speed": 350, "mins": 264, "saved": 635, "rate": 70.6, "stage": "复兴号350km/h达速"}, {"date": "2021年6月", "speed": 350, "mins": 258, "saved": 641, "rate": 71.3, "stage": "复兴号智能动车组"}, {"date": "2026年12月28日", "speed": 350, "mins": 248, "saved": 651, "rate": 72.4, "stage": "全新高标运行图·一站直达"}]
function leaveDial(city){
 if(window.parent===window)location.href=city?'./#corridor':'./'
 else window.parent.postMessage(city?'jinghu:city':'jinghu:map',location.origin)
}
function enterCity(){leaveDial(true)}
$('returnMap').onclick=()=>leaveDial(false)
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]'))leaveDial(false)})
