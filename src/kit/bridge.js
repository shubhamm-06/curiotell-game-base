export function sendComplete(stars,questionCount) { window.parent.postMessage({event:'complete',score:stars,max:questionCount},'*') }
