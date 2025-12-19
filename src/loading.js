import LoadingMask from "./utils/LoadingMask";

let loadingTimer; // Global variable to store the loading timer
function initLoading() {
    loadingTimer = setInterval(() => {
        const loadingMask = document.getElementById('funBI-loading-mask');
        if(loadingMask) {
            loadingMask.style.display = 'none';
            loadingMask.remove();
            clearInterval(loadingTimer);
            const loadingManager = new LoadingMask({})
            loadingManager.show();
			setTimeout(() => 
                {
                    loadingManager.setProgress(0.2);
                }, 1000);
            window.loadingManager = loadingManager;
        }
    }, 800);
}
initLoading();