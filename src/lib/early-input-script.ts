/**
 * Inlined at the top of the root layout: notes what a visitor types or taps in a
 * lead form before the page's scripts are ready. Read back by useEarlyInput
 * (early-input.ts), which explains why.
 */
export const EARLY_INPUT_SCRIPT = `(function(){
var d=window.__earlyLead={};
function rec(t){var f=t&&t.closest&&t.closest('[data-lead-form]');if(!f||f.hasAttribute('data-ready'))return null;var k=f.getAttribute('data-lead-form');return d[k]||(d[k]={values:{},taps:[],submitted:false})}
document.addEventListener('input',function(e){var r=rec(e.target);if(r&&e.target.name)r.values[e.target.name]=e.target.value},true);
document.addEventListener('click',function(e){var r=rec(e.target);if(!r)return;var b=e.target.closest('button:not([type=submit]),[role=checkbox]');if(!b){var l=e.target.closest('label');b=l&&l.querySelector('[role=checkbox]')}if(b&&r.taps.indexOf(b)<0)r.taps.push(b)},true);
document.addEventListener('submit',function(e){var r=rec(e.target);if(r){e.preventDefault();r.submitted=true}},true);
})();`;
