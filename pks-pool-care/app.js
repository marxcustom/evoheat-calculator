/* PK's Pool Care has expired. This file does not calculate and does not contact any server. */
(function () {
  var root = document.getElementById("root");
  if (!root) return;
  document.title = "PK's Pool Care - Pool Heating App";
  root.textContent = "";
  var main = document.createElement("main");
  main.style.cssText = "max-width:28rem;margin:0 auto;padding:24px;text-align:center;font:16px/1.5 -apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#212529;";
  var img = document.createElement("img");
  img.src = "img/pks-pool-care-logo.jpg";
  img.alt = "PK's Pool Care";
  img.style.cssText = "display:block;height:96px;width:auto;max-width:70%;object-fit:contain;margin:0 auto;";
  var p = document.createElement("p");
  p.style.margin = "16px 0 0";
  p.append("This app has expired, to continue please contact Mark on ");
  var link = document.createElement("a");
  link.href = "tel:0431752233";
  link.textContent = "0431752233";
  link.style.color = "#0b5fa5";
  p.append(link);
  main.append(img, p);
  root.append(main);
})();
