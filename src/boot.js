screen = S.team && S.manager ? "home" : "setup";
render();
if (screen === "home" && !S.welcomed) welcome();
document.fonts?.ready.then(() => fit());
Social.start();
