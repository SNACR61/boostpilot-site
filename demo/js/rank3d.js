// Layered 3D rank icon: real tier art (img/tier0..8.png) as front/back faces with dark slab layers between.
window.rank3d = function (host, k) {
  var N = 9, out = '', i;
  for (i = 0; i < N; i++) {
    var z = ((i - (N - 1) / 2) * 1.8).toFixed(1), face = i === 0 || i === N - 1;
    out += '<img class="r3-ly' + (face ? '' : ' mid') + '" src="img/tier' + k + '.png" alt="" style="--z:' + z + '">';
  }
  host.innerHTML = '<div class="r3-spin">' + out + '</div>';
};
