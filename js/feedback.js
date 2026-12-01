/* AutoStudy AI – Góp ý trực tiếp, lưu trên trình duyệt; Google Forms tùy chọn. */
(function () {
  "use strict";
  var AS = window.AS, E = AS.esc;
  var FUNCTIONS = ["Tổng quan","Kiến thức môn học","Kế hoạch học tập","Gia sư AI","Pomodoro","Active Recall","Spaced Repetition","Socratic","Kho tài liệu","Công cụ nghiên cứu","Kiểm tra kiến thức","Tiến độ học tập","Chưa sử dụng chức năng nào"];
  var SCALES = [["ease","Mức độ dễ sử dụng","Rất khó dùng","Rất dễ dùng"],["usefulness","Mức độ hữu ích cho việc học","Không hữu ích","Rất hữu ích"],["design","Đánh giá giao diện","Khó nhìn","Rõ ràng, dễ nhìn"],["overall","Đánh giá chung","Rất chưa hài lòng","Rất hài lòng"]];
  function rows() { return Array.isArray(AS.data.feedback) ? AS.data.feedback : []; }
  function formUrl() {
    var u = (window.AUTOSTUDY_CONFIG || {}).feedbackFormUrl;
    return typeof u === "string" && /^https:\/\/docs\.google\.com\/forms\/\S+$/.test(u.trim()) ? u.trim() : "";
  }
  function scale(s) {
    return '<fieldset class="field fb-scale"><legend>'+E(s[1])+' <span class="hint">(bắt buộc)</span></legend><div class="fb-ratings">'+[1,2,3,4,5].map(function(n){return '<label class="fb-rating"><input type="radio" name="'+s[0]+'" value="'+n+'" required><span class="fb-rating-tile">'+(s[0]==="overall"?'<i data-lucide="star" aria-hidden="true"></i>':'')+'<span>'+n+'</span></span></label>';}).join("")+'</div><div class="fb-endpoints"><span>'+E(s[2])+'</span><span>'+E(s[3])+'</span></div></fieldset>';
  }
  function localForm() {
    return '<section class="panel fb-local"><div class="panel-head"><h2>Đánh giá trải nghiệm</h2><span class="badge badge--rule">Lưu trên thiết bị</span></div>'+
    '<p class="panel-sub">Không cần tài khoản Google. Góp ý được lưu trong trình duyệt này, không tự gửi cho nhóm thực hiện. Sau khi lưu, hãy tải tệp CSV và gửi trực tiếp cho nhóm để tổng hợp.</p>'+
    '<form id="fb-local-form" class="fb-form"><div class="form-grid"><div class="field"><label for="fb-name">Họ tên hoặc tên hiển thị (không bắt buộc)</label><input id="fb-name" name="name" maxlength="100" autocomplete="off" placeholder="Có thể để trống"></div><div class="field"><label for="fb-major">Ngành học (bắt buộc)</label><input id="fb-major" name="major" maxlength="120" required placeholder="Ví dụ: Công nghệ kỹ thuật ô tô"></div></div>'+
    '<fieldset class="field"><legend>Chức năng đã sử dụng (chọn ít nhất một)</legend><div class="fb-options">'+FUNCTIONS.map(function(x){return '<label class="fb-option"><input type="checkbox" name="features" value="'+E(x)+'"><span>'+E(x)+'</span></label>';}).join("")+'</div><p id="fb-feature-error" class="field-error" hidden>Chọn ít nhất một chức năng hoặc chọn chưa sử dụng.</p></fieldset>'+
    '<div class="fb-scale-grid">'+SCALES.map(scale).join("")+'</div>'+
    '<div class="field"><label for="fb-comment">Nội dung góp ý (bắt buộc)</label><textarea id="fb-comment" name="comment" rows="4" required maxlength="2000" placeholder="Điều bạn thích, khó khăn hoặc lỗi gặp phải…"></textarea></div>'+
    '<div class="field"><label for="fb-suggestion">Đề xuất cải thiện (không bắt buộc)</label><textarea id="fb-suggestion" name="suggestion" rows="3" maxlength="2000" placeholder="Bạn muốn AutoStudy AI cải thiện điều gì?"></textarea></div>'+
    '<p class="hint">Không nhập mật khẩu, MSSV, điểm cá nhân hoặc thông tin nhạy cảm. Bạn có thể để trống họ tên.</p>'+
    '<div class="btn-row"><button class="btn btn--primary" type="submit"><i data-lucide="save"></i>Lưu góp ý</button><button type="reset" class="btn btn--secondary">Xóa nội dung đang nhập</button></div><p id="fb-result" role="status" aria-live="polite"></p></form></section>'+
    '<section class="panel fb-local"><div class="panel-head"><h2>Góp ý đã lưu trên thiết bị</h2><span id="fb-count" class="badge"></span></div><p class="panel-sub">Tệp xuất chỉ chứa phản hồi đã lưu trên trình duyệt này, không phải kết quả khảo sát toàn bộ sinh viên.</p><div id="fb-history"></div><div class="btn-row"><button id="fb-export" class="btn btn--secondary" type="button"><i data-lucide="download"></i>Tải góp ý CSV</button></div></section>';
  }
  function bindLocal(c) {
    var form=c.querySelector("#fb-local-form"),result=c.querySelector("#fb-result"),err=c.querySelector("#fb-feature-error"),history=c.querySelector("#fb-history"),exportBtn=c.querySelector("#fb-export");
    function paint() {
      var list=rows();
      c.querySelector("#fb-count").textContent=list.length+" phản hồi";
      exportBtn.disabled=!list.length;
      history.innerHTML=list.length?'<div class="fb-history-list">'+list.slice().reverse().map(function(r){return '<article class="fb-history-item"><div><b>'+E(r.name||"Ẩn danh")+'</b> · '+E(r.major)+'<p class="hint">'+E(r.createdAt?new Date(r.createdAt).toLocaleString("vi-VN"):"")+' · Đánh giá '+E(r.overall)+'/5</p></div><p>'+E(r.comment)+'</p>'+(r.suggestion?'<p><b>Đề xuất:</b> '+E(r.suggestion)+'</p>':'')+'<button class="btn btn--secondary" type="button" data-remove="'+E(r.id)+'">Xóa góp ý này</button></article>';}).join("")+'</div>':'<p class="hint">Chưa có góp ý nào trên thiết bị này.</p>';
    }
    form.addEventListener("change",function(e){
      if(e.target.name!=="features")return;
      var all=Array.from(form.querySelectorAll('[name="features"]')),none=all[all.length-1];
      if(e.target===none&&none.checked)all.slice(0,-1).forEach(function(x){x.checked=false;});
      else if(e.target!==none&&e.target.checked)none.checked=false;
      err.hidden=true;
    });
    form.addEventListener("reset",function(){err.hidden=true;result.textContent="";});
    form.addEventListener("submit",function(e){
      e.preventDefault();
      var d=new FormData(form),features=d.getAll("features"),major=String(d.get("major")||"").trim(),comment=String(d.get("comment")||"").trim();
      if(!features.length){err.hidden=false;form.querySelector('[name="features"]').focus();return;}
      if(!major||!comment){result.textContent="Hãy nhập ngành học và nội dung góp ý.";return;}
      var entry={id:AS.uid("fb"),createdAt:new Date().toISOString(),name:String(d.get("name")||"").trim(),major:major,features:features,comment:comment,suggestion:String(d.get("suggestion")||"").trim()};
      if(!SCALES.every(function(s){var n=Number(d.get(s[0]));entry[s[0]]=n;return Number.isInteger(n)&&n>=1&&n<=5;})){result.textContent="Hãy hoàn thành cả bốn mục đánh giá.";return;}
      var old=AS.data.feedback;
      AS.data.feedback=rows().concat([entry]);
      if(!AS.save()){AS.data.feedback=old;result.textContent="Không lưu được góp ý. Nội dung đang nhập vẫn được giữ.";return;}
      form.reset();paint();result.textContent="Đã lưu góp ý trên thiết bị này. Chưa gửi cho nhóm thực hiện; hãy tải CSV để chia sẻ.";AS.toast("Đã lưu góp ý trên trình duyệt.","ok");
    });
    exportBtn.addEventListener("click",function(){
      var list=rows();if(!list.length)return;
      var data=[["Thời gian","Họ tên","Ngành học","Chức năng đã dùng","Dễ sử dụng (1–5)","Hữu ích (1–5)","Giao diện (1–5)","Đánh giá chung (1–5)","Góp ý","Đề xuất"]];
      list.forEach(function(r){data.push([r.createdAt,r.name,r.major,(r.features||[]).join("; "),r.ease,r.usefulness,r.design,r.overall,r.comment,r.suggestion]);});
      AS.download("autostudy-gop-y-"+AS.toISODate(AS.today())+".csv",AS.toCSV(data),"text/csv;charset=utf-8");
    });
    history.addEventListener("click",async function(e){
      var b=e.target.closest("[data-remove]");if(!b)return;var id=b.dataset.remove;
      if(!await AS.confirm({title:"Xóa góp ý?",message:"Chỉ xóa phản hồi này khỏi trình duyệt hiện tại.",ok:"Xóa",danger:true}))return;
      var old=AS.data.feedback;AS.data.feedback=rows().filter(function(r){return r.id!==id;});
      if(!AS.save()){AS.data.feedback=old;return;}paint();AS.toast("Đã xóa góp ý trên thiết bị.");
    });
    paint();
  }
  function render(c){
    var url=formUrl();
    c.innerHTML='<div class="page fb-page"><header class="page-head"><div><p class="eyebrow">Đánh giá sản phẩm</p><h1 class="page-title" tabindex="-1">Góp ý</h1><p class="page-sub">Chia sẻ trải nghiệm để cải thiện AutoStudy AI. Họ tên không bắt buộc.</p></div></header>'+
    localForm()+(url?'<section class="panel"><h2>Google Forms (tùy chọn)</h2><p>Gửi phản hồi qua biểu mẫu trực tuyến khi có kết nối.</p><a class="btn btn--secondary" href="'+E(url.replace(/[?#].*$/,"").replace(/\/edit$/,"/viewform"))+'" target="_blank" rel="noopener noreferrer">Mở Google Forms (tab mới)</a></section>':"")+'</div>';
    bindLocal(c);
  }
  AS.modules["gop-y"]={title:"Góp ý",render:render};
})();