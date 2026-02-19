// static/js/pages/home.js
export function init() {
    console.log("Home module initialized");
    const btn = document.getElementById('home-btn');
    const msg = document.getElementById('msg');
    
    if (btn) {
        btn.onclick = () => {
            msg.innerText = "Button clicked in Home Page!";
        };
    }
}
