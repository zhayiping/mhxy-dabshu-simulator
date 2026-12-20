nie.define("Index", function () {
  var apiHost = "https://xyqtransfer.webapp.163.com";
  if(window.location.origin.indexOf('test') > -1){
		apiHost = "https://market-dev.webapp.163.com/xyqtransfer"
	}
  var apifd = false;

  window.alert = function (msg) {
    $(".alertPop p").html(msg);
    $(".Layer,.pop").addClass("opacity");
    $(".alertPop").show();
  }
  var menu = ca.fn.queryString('menu')
  var type = ca.fn.queryString('type')
  if (menu && menu != 5) {
    setTimeout(function () {
      $(".nav-bar .navs_a").eq(parseInt(menu) - 1).click();
      if (type && type <= $(".titleChange").eq(parseInt(menu) - 1).find('.change').length) {
        $(".titleChange").eq(parseInt(menu) - 1).find('.change').eq(parseInt(type) - 1).click();
      }
    }, 300)
  } else {
    setTimeout(function () {
      $(".nav-bar .navs_a").eq(parseInt(menu) - 1).click();
      if (type && type <= 3) {
        if (type == 0 || type == 1) {
          $('.itemcontent  .item').eq(type).addClass('on').siblings().removeClass('on')
          $('.question .jsjbox').addClass('on')
        } else if (type == 2) {
          $('.yxjtk').addClass('on')
          $('.jsjbox,.jsjbox .listbtn').removeClass('on')
          $('.itemcontent  .item').eq(type).addClass('on').siblings().removeClass('on')

        } else if (type == 3) {
          $('.kjtk').addClass('on')
          $('.jsjbox,.jsjbox .listbtn').removeClass('on')
          $('.itemcontent  .item').eq(type).addClass('on').siblings().removeClass('on')

        }
      }
    }, 300)
  }

  $('#iframe-close').click(function () {
    $('.ifarme-pop').hide()
  })
  $('.question .jsjbox').on('click', function () {
    $(this).toggleClass('on')
    $('.yxjtk,.kjtk').removeClass('on')
  })
  $('.question .listbtn').on('click', function (e) {
    e.stopPropagation();
    if ($(this).hasClass("on")) return
    var _index = $(this).attr('data-ids')
    console.log(_index);
    $(this).addClass("on").siblings(".listbtn").removeClass("on");
    if (_index >= 2) {
      $('.jsjbox .listbtn').removeClass('on')
      $('.itemcontent  .item').eq(_index).addClass('on').siblings().removeClass('on')

    } else {
      $('.yxjtk,.kjtk').removeClass('on')
      $('.itemcontent  .item').eq(_index).addClass('on').siblings().removeClass('on')

    }

  })




  $(document).ready(function () { //在文档加载完毕后执行
    //获取当前滚动条高度
    var top = $('.site_bottom').offset().top; //获取底部元素到顶的距离
    var winTop = $(window).scrollTop();

    if (winTop + $(window).height() >= top) {
      $('.nav-bar').removeClass('fixed')
    } else {
      $('.nav-bar').addClass('fixed')
    }
    $(window).scroll(function () { //开始监听滚动条
      //获取当前滚动条高度
      var top = $('.site_bottom').offset().top; //获取底部元素到顶的距离
      var winTop = $(window).scrollTop();

      if (winTop + $(window).height() >= top) {
        $('.nav-bar').removeClass('fixed')
      } else {
        $('.nav-bar').addClass('fixed')
      }
    })
  })
  var fn = {
    init: function () {
      var that = this;
      that.videoFun();
      that.clickFun();
      that.hideTopBar();
      that.searchKey();
      that.appendHtml();
      that.filterInit();
      that.expandlv(); //经验等级换算
      that.changgui(); //常规计算
      that.xiulian(); //修炼计算
      that.menpai(); //转门派计算
      that.qiannengguo(); //潜能果兑换经验
      that.zhonglingshi(); //钟灵石
      that.shmsInit(); //商会免税计算
      that.baoshiInit(); //宝石合成计算
      that.qianyuandanInit(); //人物修炼乾元丹
      that.shimen(); //师门技能升级经验计算
      that.bangpai(); //帮派技能计算
      that.qianyuandan(); //乾元丹消耗计算
      that.shenqi(); //神器
      that.zhsdaquan(); //召唤兽大全
      that.zhschangjing(); //召唤兽练级场景
      that.zhsxiulian(); //召唤兽修炼计算
      that.zhsshengji(); //召唤兽升级计算
    },
    showPop: function (className) {
      $('.Layer').addClass("on");
      var obj = $('.' + className);
      obj.show();
      var popTop = obj.height() / 2;
      var popLeft = obj.width() / 2;
      obj.css({
        'margin-top': -popTop,
        'margin-left': -popLeft
      });
      // 阻止页面滑动
      $(document.body).css("overflow-y", "hidden");

    },
    hidePop: function () {
      $('.pop').hide();
      $('.Layer').removeClass("on");
      $(".alertPop").hide();
      $(document.body).css("overflow-y", "auto");
    },
    // 判断form=zhushouapp 隐藏顶条
    hideTopBar: function () {
      var form_txt = ca.fn.queryString('form')
      if (form_txt == 'zhushouapp' && form_txt != '') {
        console.log(form_txt, 'form_txt');
        $('.bar').hide()
        $('.logoTwo').show()
        $('.nav-bar').addClass('fixedTwo')
        $('.backBox').addClass('hideTop')
        $('.site_bottom').hide()
      }
    },
    clickFun: function () {
      $(".alertPop .btn_close, .alertPop .alert_close").on("click", function(){
        $(".alertPop p").html('');
        $(".Layer,.pop").removeClass("opacity");
        $(".alertPop").hide();
      })
      $('.slideBox').on('click', '.close', function () {  //侧边浮窗关闭
        $('.slideBox').addClass('hideSlide');
      }).on('click', '.upBtn', function () {
        $('.slideBox').removeClass('hideSlide');
      })
      // 导航切换
      $('.nav-bar .navs_a').on('click', function () {
        var index = $(this).index()
        var type = $(this).attr('title');
        $(this).addClass('on').siblings().removeClass('on')
        nie.config.stats.url.addto("click=menu" + (index + 1), "点击" + type + "导航");
        var itemcontent = $('.centerBox').eq(index);
        var _item = itemcontent.find('.item.on')
        if (!_item.hasClass('imgLaoded')) {
          _item.find('img').each(function (i, v) {
            if (!$(v).attr('src')) {
              var _src = $(v).attr('data-src');
              $(v).attr('src', _src)
            }
          })
          _item.addClass('imgLaoded');
        }
        itemcontent.addClass('on').siblings().removeClass('on')
      })

      $(".centerBox .change").on('click', function () {
        var index = $(this).index()
        var text = $(this).text()
        var parent_index = $(this).parents('.centerBox').index();
        nie.config.stats.url.addto("click=list" + parent_index + "_" + (index + 1), "点击" + text);
        $(this).addClass('on').siblings().removeClass('on')
        var _item = $(this).parent().siblings().find('.item').eq(index)
        if (!_item.hasClass('imgLaoded')) {
          _item.find('img').each(function (i, v) {
            if (!$(v).attr('src')) {
              var _src = $(v).attr('data-src');
              $(v).attr('src', _src)
            }
          })
          _item.addClass('imgLaoded');
        }
        _item.addClass('on').siblings().removeClass('on')
      })
      // 人物tab切换
      /* $('.figure .change').on('click', function () {
          var index = $(this).index()
          var text = $(this).text()
          nie.config.stats.url.addto("click=list1_" + (index + 1), "点击" + text);
          $(this).addClass('on').siblings().removeClass('on')
          $('.figureBox .item').eq(index).addClass('on').siblings().removeClass('on')
      }) */
      // 技能tab切换
      /* $('.Skill .change').on('click', function () {
          var index = $(this).index()
          var text = $(this).text()
          nie.config.stats.url.addto("click=list2_" + (index + 1), "点击" + text);
          $(this).addClass('on').siblings().removeClass('on')
          $('.SkillBox .item').eq(index).addClass('on').siblings().removeClass('on')
      }) */
      // 召唤兽tab切换
      /* $('.monster .change').on('click', function () {
          var index = $(this).index()
          var text = $(this).text()
          nie.config.stats.url.addto("click=list3_" + (index + 1), "点击" + text);
          $(this).addClass('on').siblings().removeClass('on')
          $('.monsterBox .item').eq(index).addClass('on').siblings().removeClass('on')
      }) */
      // 任务tab切换
      /* $('.Task .change').on('click', function () {
          var index = $(this).index()
          var text = $(this).text()
          nie.config.stats.url.addto("click=list4_" + (index + 1), "点击" + text);
          $(this).addClass('on').siblings().removeClass('on')
          $('.TaskBox .item').eq(index).addClass('on').siblings().removeClass('on')
      }) */
      // 题库tab切换
      /* $('.itemcontent .titleChange .change').on('click', function () {
          var index = $(this).index()
          var text = $(this).text()
          nie.config.stats.url.addto("click=list4_" + (index + 1), "点击" + text);
          $(this).addClass('on').siblings().removeClass('on')
          $('.itemcontent  .item').eq(index).addClass('on').siblings().removeClass('on')
      }) */
      // 家具配方打开
      $(".stit.cursor").click(function () {
        if ($(this).hasClass("on")) {
          $(this).removeClass("on");
          $(this).siblings(".filter").hide();
        } else {
          $(this).addClass("on");
          $(this).siblings(".filter").show();
        }
      })
      $('#shms,#expTolv,#changgui,#xiulian,#menpai_nofly,#qng_exp,#shimen,#qyd,#zhsscene,#zhsxiulian,#zhsshengji').on('click', function () {
        $(this).parents(".item").find(".result input").val('')
      })
    },
    videoFun: function () {
      var $video = $('.myvideo');
      $("body").on('click', ".video", function () {
        var vurl = $(this).attr('data-video');
        if (vurl == '') {
          alert('敬请期待');
        } else {
          fn.showPop('videoPop');
          $video.attr({
            "src": vurl
          });
          $video[0].play();
        }
        $(".Layer,.close,.btn_close").on('click', function () {
          $video[0].pause();
          fn.hidePop('videoPop');
        });
      });
      $("body").on('click', '.Layer,.close', function () {
        fn.hidePop();
      });
    },
    searchKey: function () {
      var inputVal = ''
      $(".search-key").bind("focus", function () {
        $(this).addClass("search-key_focus");
      }).bind("blur", function () {
        $(this).removeClass("search-key_focus");
      }).bind("propertychange input", function () {
        var $this = $(this);
        search($this);
      });

      $(".search-clear").click(function () {
        $(this).hide().siblings('.search-key').val('');
        var $this = $(this).siblings('.search-key');
        search($this);
      })
      function search(obj) {
        // console.log(obj)
        inputVal = obj.val().replace(/\s+/g, '')
        var recipe_wrap = obj.parents(".item").find(".recipe_wrap"),
          searchli = null,
          clear = obj.siblings('.search-clear');
        if (recipe_wrap.find("ul").length) {
          searchli = recipe_wrap.find("ul li");
        }
        if (recipe_wrap.find(".search-table").length) {
          searchli = recipe_wrap.find(".search-table tbody tr");
        }
        searchli.show().removeClass('looked');
        if (!inputVal) {
          clear.hide();
          // console.log(11)
          searchli.show().removeClass('looked').find("td").removeClass('hide');
          $(".result-table").hide()
          recipe_wrap.find('h2').show();
          searchli.each(function (idx, val) {
            if ($(val).find('h3').length) {
              let tits = $(val).find('h3').text().replace(/<[^>]+>/g, "");
              $(val).find('h3').text(tits);
            }
            if ($(val).find('td').length) {
              $(val).find('td').each(function (tdidx, tdval) {
                let tdtits = $(tdval).text().replace(/<[^>]+>/g, "");
                if (tdtits) $(tdval).html(tdtits)
              })
            }
          })
          return;
        }
        clear.show();
        recipe_wrap.find('h2').hide();
        searchli.hide();
        var resultTable = [];
        searchli.each(function (idx, val) {
          if ($(val).hasClass('looked')) return true
          var tit = '';
          if ($(val).find('h3').length) {
            tit = $(val).find('h3').text().replace(/<[^>]+>/g, "");
          }
          if ($(val).find('td').length) {
            tit = $(val).html().replace(/<[^>]+>/g, "").replace(/\s*/g, "")
          }
          let testVal = PinyinMatch.match(tit, inputVal);
          if (testVal) {
            // console.log(testVal, tit)
            if ($(val).find('h3').length) {
              const highlight = testVal.length === 2 ? tit.slice(testVal[0], testVal[1] + 1) : inputVal
              tit = tit.replace(new RegExp(highlight, 'gim'), `<strong class="highlight">${highlight}</strong>`)
              $(val).find('h3').html(tit)
            }
            if ($(val).find('td').length) {
              $(val).find('td').each(function (tdidx, tdval) {
                let tdtits = $(tdval).html().replace(/<[^>]+>/g, "").replace(/\s*/g, "");
                if (tdtits) $(tdval).html(tdtits)
                const tdTestVal = PinyinMatch.match(tdtits, inputVal);
                if (tdTestVal) {
                  const tdHighlight = tdTestVal.length === 2 ? tdtits.slice(tdTestVal[0], tdTestVal[1] + 1) : inputVal
                  tdtits = tdtits.replace(new RegExp(tdHighlight, 'gim'), `<strong class="highlight">${tdHighlight}</strong>`)
                  $(tdval).html(tdtits)
                }
              })
            }
            if (obj.parents(".item").hasClass('item5_3')) {
              $(val).find('td').each(function (n, v) {
                let _text53 = $(v).text().replace(/<[^>]+>/g, "").replace(/\s*/g, "")
                let testValJsj = PinyinMatch.match(_text53, inputVal);
                if (testValJsj) {
                  var itemObj = {}
                  // 判断是不是标题
                  if ($(v).attr('rowspan')) {
                    $(val).show().addClass('looked');
                    $(val).next().show().addClass('looked');
                    if (searchli.eq(idx + 2).find('td').length == searchli.eq(idx + 3).find('td').length) {
                      searchli.eq(idx + 2).show().addClass('looked');
                      searchli.eq(idx + 3).show().addClass('looked');
                    }
                  } else {
                    //找icon和标题
                    var prevTd = $(val).prev('tr')
                    if (prevTd.find('td').length == $(val).find('td').length) {
                      itemObj['text'] = _text53
                      itemObj['icon'] = prevTd.find('td').eq(n).find('img').attr('src');
                      if ($(val).attr('data-names')) {
                        itemObj['type'] = $(val).attr('data-names');
                      } else {
                        itemObj['type'] = prevTd.prev('tr').prev('tr').find('td').eq(0).text();
                      }
                    } else {
                      itemObj['text'] = _text53
                      itemObj['icon'] = prevTd.find('td').eq(n + 1).find('img').attr('src');
                      itemObj['type'] = prevTd.find('td').eq(0).text();
                    }
                    resultTable.push(itemObj)
                  }
                }
              })
            } else {
              $(val).show();
            }
          }
          if (idx == searchli.length - 1 && obj.parents(".item").hasClass('item5_3') && resultTable.length) {
            getresTable(resultTable)
          } else {
            $(".result-table table").html('');
          }
        })

      }

      function getresTable(arr) {
        var $table = $(".result-table table")
        var trLen = 0;
        $table.html('');
        $(".result-table").show();
        $.each(arr, function (i, obj) {
          // console.log('getresTable', obj)

          const tdTestVal53 = PinyinMatch.match(obj.text, inputVal);
          const highlight53 = tdTestVal53.length === 2 ? obj.text.slice(tdTestVal53[0], tdTestVal53[1] + 1) : inputVal
          obj.text = obj.text.replace(new RegExp(highlight53, 'gim'), `<strong class="highlight">${highlight53}</strong>`)
          if ($table.find('tr[data-text="' + obj.type + '"]').length) {
            var $tr = $table.find('tr[data-text="' + obj.type + '"]');
            $tr.append('<td><font size=""><img src="' + obj.icon + '" alt="icon"></font></td>');
            $tr.next().append('<td><font size="">' + obj.text + '</font></td>');
          } else {
            $table.append('<tr data-text="' + obj.type + '"></tr><tr></tr>');
            trLen += 2
            $table.find('tr').eq(trLen - 2).append('<td colspan="1" rowspan="2"><font size=""><b>' + obj.type + '</b></font></td>')
            $table.find('tr').eq(trLen - 2).append('<td><font size=""><img src="' + obj.icon + '" alt="icon"></font></td>')
            $table.find('tr').eq(trLen - 1).append('<td><font size="">' + obj.text + '</font></td>')
          }
        })

        for (var i = 0; i < $table.find('tr').length; i++) {
          var t = 0;
          var $tr1 = $table.find('tr').eq(i)
          if ($tr1.attr('data-text')) {
            t = 8
          } else {
            t = 7
          }
          for (var j = $tr1.find('td').length; j < t; j++) {
            // const element = array[j];
            $tr1.append('<td></td>');
          }


        }
      }

      // $(".result-table table").append('<tr></tr><tr></tr>');
    },

    filterInit: function () {
      $(".filter").on("click", "li", function () {
        if ($(this).hasClass("on")) return
        var _this = $(this);
        _this.addClass("on").siblings("li").removeClass("on");
        _this.parents(".filter").hide();
        _this.parents(".filter").siblings(".stit").removeClass("on");
        var name = _this.attr('name'),
          recipeWrap = _this.parents(".item").find(".recipe_wrap");
        if (name == "all") {
          recipeWrap.find("section").show();
        } else {
          recipeWrap.find("section").hide();
          recipeWrap.find("section#" + name).show();
        }
      })
    },
    appendHtml: function () {
      $(".recipe_wrap .pecipe-list li h3").click(function () {
        var parent = $(this).parent("li")
        if (parent.hasClass("on")) {
          parent.removeClass("on");
        } else {
          parent.addClass("on");
          if (parent.hasClass('hasget')) return
          if (parent.parents(".item").hasClass("item2_4") ||
            parent.parents(".item").hasClass("item1_8") ||
            parent.parents(".item").hasClass("item2_12") ||
            parent.parents(".item").hasClass("item3_1")) return
          parent.addClass("hasget");
          render_content(parent, "tmpl");

        }
      })

      function render_content(obj, tname) {
        var item = $(obj);
        var tmpl = item.attr(tname);
        var template = TrimPath.processDOMTemplate(tmpl, {});
        $('#cont_' + tmpl).html(template);
      }
    },
    isNumber: function (val) {
      return /^\d+$/.test(val);
    },
    isFloor: function (val) {
      return /^[0-9][0-9]*[\.][0-9]{1,2}$/.test(val);
    },
    shmsInit: function () {
      $("#shms").click(function () {
        var syzs = $("#syzs").val();
        var dms = $("#dms").val();
        $(this).parents(".item").find(".result input").val('');
        nie.config.stats.url.addto("click=shms", "商会免税计算");
        if (!fn.isNumber(syzs) || !fn.isNumber(dms)) {
          alert('请输入正确的数字');
        } else {
          var zfy = syzs * 1000 * dms
          $("#zfy").val(zfy)
        }
      })
    },
    baoshiInit: function () {
      //console.log($("#baoshiselect option:selected").val())
      $("#baoshi").click(function () {
        var baoshitype = $("#baoshiselect option:selected").val(),
          chushu = baoshitype == 'putong' ? 2 : 3,
          limit = baoshitype == 'putong' ? 20 : 11;
        var baoshilv = $("#target").val(),
          baoshijg = $("#onepri").val();
        $(this).parents(".item").find(".result input").val('');
        nie.config.stats.url.addto("click=baoshi", "宝石合成计算");
        if (!fn.isNumber(baoshilv)) {
          alert('请输入正确的等级');
        } else if (baoshilv > limit) {
          alert('等级输入有误，上限为' + limit);
        } else if (!fn.isNumber(baoshijg) && !fn.isFloor(baoshijg)) {
          alert('请输入正确的宝石价格');
        } else {
          var amount = Math.pow(chushu, (baoshilv - 1));
          var amount2 = Math.pow(chushu, (baoshilv - 2));
          var amount3 = Math.pow(chushu, (baoshilv - 3));
          var money = amount * baoshijg;
          $("#amount").val(amount)
          $("#amount2").val(amount2)
          $("#amount3").val(amount3)
          $("#money").val(money)
        }
      })
    },
    qianyuandanInit: function () {
      $("#qianyuandan").click(function () {
        var x = $("#mark").val();
        nie.config.stats.url.addto("click=qianyuandan", "人物修炼乾元丹");
        if (!fn.isNumber(x)) {
          $("#grade").text("您输入的不是数字");
          return;
        }
        if (x >= 1 && x <= 24) {
          $("#grade").text(" 抱歉，您暂时不够强大进行人物修炼和召唤兽修炼，请提升您的等级")
        } else if (x >= 25 && x <= 119) {
          $("#grade").text("您的修炼等级上限是 :" + Math.floor(x / 5 - 4) + " 您的召唤兽修炼等级是 :" + Math.floor(x / 5 - 4));
        } else if (x >= 120 && x <= 145) {
          $("#grade").text("未飞升的角色人物修炼和召唤兽修炼上限都是：20 " + " 已飞升的角色人物修炼和召唤兽修炼上限都是：" + Math.floor(x / 5 - 4));
        } else if (x >= 146 && x <= 175) {
          $("#grade").text("未飞升的角色人物修炼和召唤兽修炼上限都是：25 ");
        } else {
          $("#grade").text("输入数据超出范围");
        }

        var y = x;
        if (!fn.isNumber(y)) {
          $("#qydan").text("您输入的不是数字");
          return;
        }
        if (y >= 1 && y <= 68) {
          $("#qydan").text("您还不足够强大学习潜元丹，请提升您的等级。");
        } else if (y >= 69 && y <= 88) {
          $("#qydan").text("您可学习的潜元丹数量是 ： 1");
        } else if (y >= 89 && x <= 108) {
          $("#qydan").text("您可学习的潜元丹数量是 ： 2");
        } else if (y >= 109 && x <= 128) {
          $("#qydan").text("您可学习的潜元丹数量是 ： 3");
        } else if (y >= 129 && x <= 154) {
          $("#qydan").text("您可学习的潜元丹数量是 ： 4");
        } else if (y >= 155 && x <= 158) {
          $("#qydan").text("您可学习的潜元丹数量是 ： 5");
        } else if (y >= 159 && x <= 163) {
          $("#qydan").text("您可学习的潜元丹数量是 ： 6");
        } else if (y >= 164 && x <= 167) {
          $("#qydan").text("您可学习的潜元丹数量是 ： 7");
        } else if (y >= 168 && x <= 170) {
          $("#qydan").text("您可学习的潜元丹数量是 ： 8");
        } else if (y >= 171 && x <= 175) {
          $("#qydan").text("您可学习的潜元丹数量是 ： 9");
        } else {
          $("#qydan").text("输入数据超出范围");
        }
      })
    },
    // 接口请求
    ajaxFn: function(data, success) {
      if(apifd) {
        return;
      }
      apifd = true;
      $.ajax({
        url: apiHost + data.url,
        data: data.query,
        traditional: false,
        dataType: "jsonp",
        success: function(result) {
          if (result.status === 'ok') {
            success && success(result.data)
          } else if (result.status == "biz_err") {
            // error && error(result)
            alert(result.msg)
          } else {
            alert("网络错误，请刷新重试")
          }
        },
        error: function() {
          alert("网络错误，请刷新重试")
        },
        complete: function (){
          apifd = false;
        }
      });
    },
    expandlv: function () {
      var that = this;

      $("#lvToexp").click(function () {
        var fromLevel = parseInt($(".fromLevel").val());
        var toLevel = parseInt($(".toLevel").val());
        $(this).siblings(".result").find('input').val('');
        nie.config.stats.url.addto("click=lvToexp", "等级换算经验");

        if (!fn.isNumber(fromLevel) || fromLevel < 0 || fromLevel > 175) {
          alert('当前等级输入有误，等级范围0-175');
          return
        }
        if (!fn.isNumber(toLevel) || fromLevel < 0 || toLevel > 175) {
          alert('目标等级输入有误，等级范围0-175');
          return
        }
        if (fromLevel >= toLevel) {
          alert('请输入正确的范围');
          return
        }

        that.ajaxFn({
          url: '/api/get_role_need_exp_to_grade',
          query: {
            from_grade: fromLevel,
            to_grade: toLevel
          }
        },(data)=>{
          console.log('查询角色升级经验:',data)
          $(".item1_1 .needExp").val(data.exp)
        })
      })


      $("#expTolv").click(function () {
        var fromExp = parseInt($(".fromExp").val());
        var nowLevel = parseInt($(".nowLevel").val());
        $(this).parents(".item").find(".result input").val('');
        nie.config.stats.url.addto("click=expTolv", "经验换算等级");

        if (!fn.isNumber(fromExp)) {
          alert('当前经验输入有误');
          return
        }
        if (!fn.isNumber(nowLevel) || nowLevel < 1 || nowLevel > 175) {
          alert('当前等级输入有误，等级范围1-175');
          return
        }

        // if (nowLevel == 175) {
        //   $(".item1_1 .reachLevel").val(175)
        //   $(".item1_1 .residueExp").val(fromExp)
        //   return
        // }

        that.ajaxFn({
          url: '/api/get_obj_grade_by_exp',
          query: {
            current_grade: nowLevel,
            exp: fromExp
          }
        },(data)=>{
          console.log('经验换算等级:',data)
          $(".item1_1 .reachLevel").val(data.new_grade)
          $(".item1_1 .residueExp").val(data.left_exp)
        })
        
      })
      // console.log(expdata)

    },
    changgui: function () {
      $("#changgui").click(function () {
        var roleLevel = $(".roleLevel").val();
        $(this).parents(".item").find(".result input").val('');
        nie.config.stats.url.addto("click=changgui", "人物常规计算");
        if (!fn.isNumber(roleLevel) || roleLevel > 175) {
          alert('人物等级输入有误');
          return
        }
        var skillLimit = parseInt(roleLevel - roleLevel / 5 - 10);
        var moneyLimit = roleLevel * roleLevel * 2000 + 10000;
        //console.log(moneyLimit)
        skillLimit = (roleLevel > 19 ? skillLimit : 0) <= 0 ? '无' : skillLimit
        moneyLimit = moneyLimit <= 30000000 ? moneyLimit : 30000000

        $(".item1_2 .skillLimit").val(skillLimit)
        $(".item1_2 .moneyLimit").val(moneyLimit)
      })
    },
    xiulian: function () {
      var that = this;
      $("#xiulian").click(function () {
        var fromVal = parseInt($(".fromVal").val());
        var toVal = parseInt($(".toVal").val());
        var type = $("#xiulianselect option:selected").val();
        $(this).parents(".item").find(".result input").val('');
        nie.config.stats.url.addto("click=xiulian", "人物修炼计算");

        if (!fn.isNumber(fromVal) || fromVal < 0 || fromVal > 25 ) {
          alert('目前修炼等级输入有误，等级范围0-25');
          return
        }
        if (!fn.isNumber(toVal) || toVal < 0 || toVal > 25 ) {
          alert('目标修炼等级输入有误，等级范围0-25');
          return
        }
        if (fromVal >= toVal) {
          alert('请输入正确的范围');
          return
        }

        that.ajaxFn({
          url: '/api/get_expt_need_res_by_lv_range',
          query: {
            expt_type: type,
            from_lv: fromVal,
            to_lv: toVal
          }
        },(data)=>{
          console.log('角色修炼计算:',data)
          $("#jingyan").val(data.exp_sum)
          $("#dengji_limit").val(data.min_role_grade)
          $("#banggong").val(data.need_bg)
          $("#zicai").val(data.zc_sum)
          $("#jinqian").val(data.cash_sum/10000 + "万")
        })

      })
    },
    menpai: function () {
      var MAX_EXP = 1000000000;
      var level_exp = {
        60: 1091704,
        61: 1146206,
        62: 1202493,
        63: 1260595,
        64: 1320540,
        65: 1382356,
        66: 1446074,
        67: 1511721,
        68: 1579327,
        69: 1648920,
        70: 1720528,
        71: 1794182,
        72: 1869909,
        73: 1947739,
        74: 2027700,
        75: 2109820,
        76: 2194130,
        77: 2280657,
        78: 2369431,
        79: 2460480,
        80: 2553832,
        81: 2649518,
        82: 2747565,
        83: 2848003,
        84: 2950860,
        85: 3056164,
        86: 3163946,
        87: 3274233,
        88: 3387055,
        89: 3502439,
        90: 3620416,
        91: 3741014,
        92: 3864261,
        93: 3990187,
        94: 4118820,
        95: 4250188,
        96: 4384322,
        97: 4521249,
        98: 4660999,
        99: 4803600,
        100: 4998572,
        101: 5199420,
        102: 5406262,
        103: 5619215,
        104: 5838399,
        105: 6063935,
        106: 6295943,
        107: 6534547,
        108: 6779869,
        109: 7032037,
        110: 7291174,
        111: 7557409,
        112: 7830871,
        113: 8111688,
        114: 8399991,
        115: 8695914,
        116: 8999587,
        117: 9311146,
        118: 9630727,
        119: 9958464,
        120: 10294498,
        121: 10638965,
        122: 10992006,
        123: 11353762,
        124: 11724375,
        125: 12103990,
        126: 12492750,
        127: 12890801,
        128: 13298290,
        129: 13715364,
        130: 14142175,
        131: 14578870,
        132: 15025603,
        133: 15482526,
        134: 15949791,
        135: 16427556,
        136: 16915975,
        137: 17415205,
        138: 17925406,
        139: 18446736,
        140: 18979357,
        141: 19523431,
        142: 20079119,
        143: 20646587,
        144: 21225999,
        145: 43635046,
        146: 44842652,
        147: 46075152,
        148: 47332888,
        149: 48616200,
        150: 74888152,
        151: 76891406,
        152: 78934587,
        153: 81018220,
        154: 83142837,
        155: 85308972,
        156: 87517162,
        157: 89767948,
        158: 92061874,
        159: 94399488,
        160: 129041789,
        161: 132277319,
        162: 135573318,
        163: 138930535,
        164: 142349724,
        165: 218747465,
        166: 224065581,
        167: 229480087,
        168: 234992140,
        169: 240602905,
        170: 533679362,
        171: 819407100,
        172: 1118169947,
        173: 1430306664,
        174: 1756161225,
        175: 2096082853
      };
      var qianneng_exp = [
        10000000, 10150000, 10300000, 10450000, 10600000, 10750000, 10900000, 11050000, 11200000, 11350000,
        11500000, 11650000, 11800000, 11950000, 12100000, 12250000, 12400000, 12550000, 12700000, 12850000,
        13000000, 13150000, 13300000, 13450000, 13600000, 13750000, 13900000, 14050000, 14200000, 14350000,
        14500000, 14650000, 14800000, 14950000, 15100000, 15250000, 15400000, 15550000, 15700000, 15850000,
        16000000, 16150000, 16300000, 16450000, 16600000, 16750000, 16900000, 17050000, 17200000, 17350000,
        17500000, 17650000, 17800000, 17950000, 18100000, 18250000, 18400000, 18550000, 18700000, 18850000,
        19000000, 19150000, 19300000, 19450000, 19600000, 19750000, 19900000, 20050000, 20200000, 20350000,
        20500000, 20650000, 20800000, 20950000, 21100000, 21250000, 21400000, 21550000, 21700000, 21850000,
        22000000, 22150000, 22300000, 22450000, 22600000, 22750000, 22900000, 23050000, 23200000, 23350000,
        23500000, 23650000, 23800000, 23950000, 24100000, 24250000, 24400000, 24550000, 24700000, 24850000,
        25800000, 26600000, 27400000, 28200000, 29000000, 29800000, 30600000, 31400000, 32200000, 33000000,
        33800000, 34600000, 35400000, 36200000, 37000000, 37800000, 38600000, 39400000, 40200000, 41000000,
        41800000, 42600000, 43400000, 44200000, 45000000, 45800000, 46600000, 47400000, 48200000, 49000000,
        49800000, 50600000, 51400000, 52200000, 53000000, 53800000, 54600000, 55400000, 56200000, 57000000,
        57800000, 58600000, 59400000, 60200000, 61000000, 61800000, 62600000, 63400000, 64200000, 65000000,
        66200000, 67400000, 68600000, 69800000, 71000000, 72200000, 73400000, 74600000, 75800000, 77000000,
        78200000, 79400000, 80600000, 81800000, 83000000, 84200000, 85400000, 86600000, 87800000, 89000000,
        90200000, 91400000, 92600000, 93800000, 95000000, 96200000, 97400000, 98600000, 99800000, 101000000,
        102200000, 103400000, 104600000, 105800000, 107000000, 108200000, 109400000, 110600000, 111800000,
        113000000, 114200000, 115400000, 116600000, 117800000, 119000000, 120200000, 121400000, 122600000,
        123800000, 125000000
      ];

      function get_exp(level, total_exp) {
        var upgrade_exp = level_exp[level];
        var exp = 120 * level * level * level + upgrade_exp * 0.2 + total_exp * 0.02;
        exp = parseInt(exp);
        if (exp > MAX_EXP) exp = MAX_EXP;
        return exp;
      }

      function get_qianneng(qianneng_num, exp) {
        var num = 0;
        var consume_exp = 0;
        while (consume_exp < exp && qianneng_num > num) {
          consume_exp += qianneng_exp[qianneng_num - num - 1];
          num += 1;
        }

        if (consume_exp < exp) {
          num = 0;
          consume_exp = 0;
          while (consume_exp < exp) {
            consume_exp += qianneng_exp[num];
            num += 1;
          }
        }

        return num;
      }
      $("#menpai_nofly").click(function () {
        var nofly_exp = parseInt($("#nofly_exp").val());
        var nofly_level = parseInt($("#nofly_level").val());
        $(this).parents(".item").find(".result input").val('');
        nie.config.stats.url.addto("click=menpai_nofly", "门派未飞升计算");
        if (!fn.isNumber(nofly_exp)) {
          alert('请输入正确的总经验值');
          return
        }
        if (!fn.isNumber(nofly_level) || !(nofly_level in level_exp)) {
          alert('请输入正确的人物等级');
          return
        }

        var exp = get_exp(nofly_level, nofly_exp);
        $("#nofly_result").val(exp);

      })

      $("#menpai_fly").click(function () {
        $("#fly_result").val("");
        $("#qianneng_result").val("");
        $(this).parents(".item").find(".result input").val('');
        nie.config.stats.url.addto("click=menpai_fly", "门派已飞升计算");
        var total_exp = parseInt($('#fly_exp').val());
        if (!fn.isNumber(total_exp) || total_exp < 0) {
          alert('请输入正确的总经验值');
          return;
        }

        var level = parseInt($('#fly_level').val());
        if (!fn.isNumber(level) || level < 129 || !(level in level_exp)) {
          alert('请输入正确的人物等级');
          return;
        }

        var qianneng_num = parseInt($('#qianneng_num').val());
        if (!fn.isNumber(qianneng_num) || qianneng_num < 0 || qianneng_num > qianneng_exp.length) {
          alert('请输入正确的潜能果数量');
          return;
        }

        var exp = get_exp(level, total_exp);
        var qianneng = get_qianneng(qianneng_num, exp);
        $("#fly_result").val(exp);
        if (qianneng > qianneng_num) {
          $("#qianneng_txt").html("您目前食用的潜能果数量过低，需要至少食用潜能果");
          $("#qianneng_result").val(qianneng);
        } else {
          $("#qianneng_txt").html("需要扣除潜能果");
          $("#qianneng_result").val(qianneng);
        }
      })
    },
    qiannengguo: function () {
      var qiannengexp = [{
        id: 0,
        exp: 0
      },
      {
        id: 1,
        exp: 1000
      },
      {
        id: 2,
        exp: 1015
      },
      {
        id: 3,
        exp: 1030
      },
      {
        id: 4,
        exp: 1045
      },
      {
        id: 5,
        exp: 1060
      },
      {
        id: 6,
        exp: 1075
      },
      {
        id: 7,
        exp: 1090
      },
      {
        id: 8,
        exp: 1105
      },
      {
        id: 9,
        exp: 1120
      },
      {
        id: 10,
        exp: 1135
      },
      {
        id: 11,
        exp: 1150
      },
      {
        id: 12,
        exp: 1165
      },
      {
        id: 13,
        exp: 1180
      },
      {
        id: 14,
        exp: 1195
      },
      {
        id: 15,
        exp: 1210
      },
      {
        id: 16,
        exp: 1225
      },
      {
        id: 17,
        exp: 1240
      },
      {
        id: 18,
        exp: 1255
      },
      {
        id: 19,
        exp: 1270
      },
      {
        id: 20,
        exp: 1285
      },
      {
        id: 21,
        exp: 1300
      },
      {
        id: 22,
        exp: 1315
      },
      {
        id: 23,
        exp: 1330
      },
      {
        id: 24,
        exp: 1345
      },
      {
        id: 25,
        exp: 1360
      },
      {
        id: 26,
        exp: 1375
      },
      {
        id: 27,
        exp: 1390
      },
      {
        id: 28,
        exp: 1405
      },
      {
        id: 29,
        exp: 1420
      },
      {
        id: 30,
        exp: 1435
      },
      {
        id: 31,
        exp: 1450
      },
      {
        id: 32,
        exp: 1465
      },
      {
        id: 33,
        exp: 1480
      },
      {
        id: 34,
        exp: 1495
      },
      {
        id: 35,
        exp: 1510
      },
      {
        id: 36,
        exp: 1525
      },
      {
        id: 37,
        exp: 1540
      },
      {
        id: 38,
        exp: 1555
      },
      {
        id: 39,
        exp: 1570
      },
      {
        id: 40,
        exp: 1585
      },
      {
        id: 41,
        exp: 1600
      },
      {
        id: 42,
        exp: 1615
      },
      {
        id: 43,
        exp: 1630
      },
      {
        id: 44,
        exp: 1645
      },
      {
        id: 45,
        exp: 1660
      },
      {
        id: 46,
        exp: 1675
      },
      {
        id: 47,
        exp: 1690
      },
      {
        id: 48,
        exp: 1705
      },
      {
        id: 49,
        exp: 1720
      },
      {
        id: 50,
        exp: 1735
      },
      {
        id: 51,
        exp: 1750
      },
      {
        id: 52,
        exp: 1765
      },
      {
        id: 53,
        exp: 1780
      },
      {
        id: 54,
        exp: 1795
      },
      {
        id: 55,
        exp: 1810
      },
      {
        id: 56,
        exp: 1825
      },
      {
        id: 57,
        exp: 1840
      },
      {
        id: 58,
        exp: 1855
      },
      {
        id: 59,
        exp: 1870
      },
      {
        id: 60,
        exp: 1885
      },
      {
        id: 61,
        exp: 1900
      },
      {
        id: 62,
        exp: 1915
      },
      {
        id: 63,
        exp: 1930
      },
      {
        id: 64,
        exp: 1945
      },
      {
        id: 65,
        exp: 1960
      },
      {
        id: 66,
        exp: 1975
      },
      {
        id: 67,
        exp: 1990
      },
      {
        id: 68,
        exp: 2005
      },
      {
        id: 69,
        exp: 2020
      },
      {
        id: 70,
        exp: 2035
      },
      {
        id: 71,
        exp: 2050
      },
      {
        id: 72,
        exp: 2065
      },
      {
        id: 73,
        exp: 2080
      },
      {
        id: 74,
        exp: 2095
      },
      {
        id: 75,
        exp: 2110
      },
      {
        id: 76,
        exp: 2125
      },
      {
        id: 77,
        exp: 2140
      },
      {
        id: 78,
        exp: 2155
      },
      {
        id: 79,
        exp: 2170
      },
      {
        id: 80,
        exp: 2185
      },
      {
        id: 81,
        exp: 2200
      },
      {
        id: 82,
        exp: 2215
      },
      {
        id: 83,
        exp: 2230
      },
      {
        id: 84,
        exp: 2245
      },
      {
        id: 85,
        exp: 2260
      },
      {
        id: 86,
        exp: 2275
      },
      {
        id: 87,
        exp: 2290
      },
      {
        id: 88,
        exp: 2305
      },
      {
        id: 89,
        exp: 2320
      },
      {
        id: 90,
        exp: 2335
      },
      {
        id: 91,
        exp: 2350
      },
      {
        id: 92,
        exp: 2365
      },
      {
        id: 93,
        exp: 2380
      },
      {
        id: 94,
        exp: 2395
      },
      {
        id: 95,
        exp: 2410
      },
      {
        id: 96,
        exp: 2425
      },
      {
        id: 97,
        exp: 2440
      },
      {
        id: 98,
        exp: 2455
      },
      {
        id: 99,
        exp: 2470
      },
      {
        id: 100,
        exp: 2485
      },
      {
        id: 101,
        exp: 2580
      },
      {
        id: 102,
        exp: 2660
      },
      {
        id: 103,
        exp: 2740
      },
      {
        id: 104,
        exp: 2820
      },
      {
        id: 105,
        exp: 2900
      },
      {
        id: 106,
        exp: 2980
      },
      {
        id: 107,
        exp: 3060
      },
      {
        id: 108,
        exp: 3140
      },
      {
        id: 109,
        exp: 3220
      },
      {
        id: 110,
        exp: 3300
      },
      {
        id: 111,
        exp: 3380
      },
      {
        id: 112,
        exp: 3460
      },
      {
        id: 113,
        exp: 3540
      },
      {
        id: 114,
        exp: 3620
      },
      {
        id: 115,
        exp: 3700
      },
      {
        id: 116,
        exp: 3780
      },
      {
        id: 117,
        exp: 3860
      },
      {
        id: 118,
        exp: 3940
      },
      {
        id: 119,
        exp: 4020
      },
      {
        id: 120,
        exp: 4100
      },
      {
        id: 121,
        exp: 4180
      },
      {
        id: 122,
        exp: 4260
      },
      {
        id: 123,
        exp: 4340
      },
      {
        id: 124,
        exp: 4420
      },
      {
        id: 125,
        exp: 4500
      },
      {
        id: 126,
        exp: 4580
      },
      {
        id: 127,
        exp: 4660
      },
      {
        id: 128,
        exp: 4740
      },
      {
        id: 129,
        exp: 4820
      },
      {
        id: 130,
        exp: 4900
      },
      {
        id: 131,
        exp: 4980
      },
      {
        id: 132,
        exp: 5060
      },
      {
        id: 133,
        exp: 5140
      },
      {
        id: 134,
        exp: 5220
      },
      {
        id: 135,
        exp: 5300
      },
      {
        id: 136,
        exp: 5380
      },
      {
        id: 137,
        exp: 5460
      },
      {
        id: 138,
        exp: 5540
      },
      {
        id: 139,
        exp: 5620
      },
      {
        id: 140,
        exp: 5700
      },
      {
        id: 141,
        exp: 5780
      },
      {
        id: 142,
        exp: 5860
      },
      {
        id: 143,
        exp: 5940
      },
      {
        id: 144,
        exp: 6020
      },
      {
        id: 145,
        exp: 6100
      },
      {
        id: 146,
        exp: 6180
      },
      {
        id: 147,
        exp: 6260
      },
      {
        id: 148,
        exp: 6340
      },
      {
        id: 149,
        exp: 6420
      },
      {
        id: 150,
        exp: 6500
      },
      {
        id: 151,
        exp: 6620
      },
      {
        id: 152,
        exp: 6740
      },
      {
        id: 153,
        exp: 6860
      },
      {
        id: 154,
        exp: 6980
      },
      {
        id: 155,
        exp: 7100
      },
      {
        id: 156,
        exp: 7220
      },
      {
        id: 157,
        exp: 7340
      },
      {
        id: 158,
        exp: 7460
      },
      {
        id: 159,
        exp: 7580
      },
      {
        id: 160,
        exp: 7700
      },
      {
        id: 161,
        exp: 7820
      },
      {
        id: 162,
        exp: 7940
      },
      {
        id: 163,
        exp: 8060
      },
      {
        id: 164,
        exp: 8180
      },
      {
        id: 165,
        exp: 8300
      },
      {
        id: 166,
        exp: 8420
      },
      {
        id: 167,
        exp: 8540
      },
      {
        id: 168,
        exp: 8660
      },
      {
        id: 169,
        exp: 8780
      },
      {
        id: 170,
        exp: 8900
      },
      {
        id: 171,
        exp: 9020
      },
      {
        id: 172,
        exp: 9140
      },
      {
        id: 173,
        exp: 9260
      },
      {
        id: 174,
        exp: 9380
      },
      {
        id: 175,
        exp: 9500
      },
      {
        id: 176,
        exp: 9620
      },
      {
        id: 177,
        exp: 9740
      },
      {
        id: 178,
        exp: 9860
      },
      {
        id: 179,
        exp: 9980
      },
      {
        id: 180,
        exp: 10100
      },
      {
        id: 181,
        exp: 10220
      },
      {
        id: 182,
        exp: 10340
      },
      {
        id: 183,
        exp: 10460
      },
      {
        id: 184,
        exp: 10580
      },
      {
        id: 185,
        exp: 10700
      },
      {
        id: 186,
        exp: 10820
      },
      {
        id: 187,
        exp: 10940
      },
      {
        id: 188,
        exp: 11060
      },
      {
        id: 189,
        exp: 11180
      },
      {
        id: 190,
        exp: 11300
      },
      {
        id: 191,
        exp: 11420
      },
      {
        id: 192,
        exp: 11540
      },
      {
        id: 193,
        exp: 11660
      },
      {
        id: 194,
        exp: 11780
      },
      {
        id: 195,
        exp: 11900
      },
      {
        id: 196,
        exp: 12020
      },
      {
        id: 197,
        exp: 12140
      },
      {
        id: 198,
        exp: 12260
      },
      {
        id: 199,
        exp: 12380
      },
      {
        id: 200,
        exp: 12500
      },

      ]

      function addSum(form, to) {
        var sum = 0;
        for (var i = form; i <= to; i++) {
          //console.log(expdata[i])
          sum += parseInt(qiannengexp[i]['exp'])
        }
        return sum
      }
      $("#qng_exp").click(function () {
        var qng1 = parseInt($("#qng1").val());
        var qng2 = parseInt($("#qng2").val());
        $(this).parents(".item").find(".result input").val('');
        nie.config.stats.url.addto("click=qiannengguo", "潜能果兑换经验");
        if (!fn.isNumber(qng1) || !fn.isNumber(qng2) ||
          qng1 > 200 || qng2 > 200 || qng1 > qng2) {
          alert('潜能果数量输入有误')
          return
        }
        $("#output1").val(addSum(qng1 + 1, qng2))

      })
    },
    zhonglingshi: function () {
      $.each(zhonglingshidata, function (idx, val) {

        $(".item1_10 .pecipe-list").append('<li data-id="' + val.id + '">\
                    <h3>' + val.name + '</h3>\
                    <div class="recipe-cont l_Layout"></div>\
                </li>');
        //console.log(idx)
      })

      $(".item1_10 .pecipe-list").on("click", 'li h3', function () {
        var parent = $(this).parent("li");
        var id = parseInt(parent.data('id')) - 1;
        if (parent.hasClass("on")) {
          parent.removeClass("on");
        } else {
          parent.addClass("on");
          if (parent.hasClass('hasget')) return
          parent.addClass("hasget");
          var thisdata = zhonglingshidata[id];
          var tbclass = typeof thisdata.tiexiao == 'object' ? 'table2' : ''
          //console.log(typeof thisdata.tiexiao)
          var html = "<article>";

          html += "<h4>特效效果</h4>"
          if (!tbclass) {
            html += "<p>" + thisdata.tiexiao + "</p>"
          } else {
            $.each(thisdata.tiexiao, function (i, v) {
              html += "<p>" + v + "</p>"
            })
          }

          html += "<h4>套装效果</h4>"
          html += "<p>" + thisdata.taozhuang + "</p>"
          html += "<table class='zls-table'><tr><td>等级</td><td>8级</td><td>16级</td><td>24级</td><td>28级</td><td>32级</td></tr>\
                            <tr><td>伤害</td>\
                            <td>" + thisdata['8'].split("-")[0] + "</td>\
                            <td>" + thisdata['16'].split("-")[0] + "</td>\
                            <td>" + thisdata['24'].split("-")[0] + "</td>\
                            <td>" + thisdata['28'].split("-")[0] + "</td>\
                            <td>" + thisdata['32'].split("-")[0] + "</td>\
                            </tr>"
          if (!!thisdata['8'].split("-")[1]) {
            html += "<tr><td>抗封</td>\
                                <td>" + thisdata['8'].split("-")[1] + "</td>\
                                <td>" + thisdata['16'].split("-")[1] + "</td>\
                                <td>" + thisdata['24'].split("-")[1] + "</td>\
                                <td>" + thisdata['28'].split("-")[1] + "</td>\
                                <td>" + thisdata['32'].split("-")[1] + "</td>\
                                </tr>"
          }
          html += "</table></article>"
          parent.find('.recipe-cont').html(html);
        }
      })
    },
    shimen: function () {
      var that = this;

      $("#shimen").click(function () {
        var shimen_from_val = parseInt($(".shimen_from_val").val());
        var shimen_to_val = parseInt($(".shimen_to_val").val());
        $(this).parents(".item").find(".result input").val('');
        nie.config.stats.url.addto("click=shimen", "师门技能升级经验计算");

        if (!fn.isNumber(shimen_from_val) || shimen_from_val < 0 || shimen_from_val > 180) {
          alert('当前等级输入有误，等级范围0-180');
          return
        }
        if (!fn.isNumber(shimen_to_val) || shimen_to_val < 0 || shimen_to_val > 180) {
          alert('到达等级输入有误，等级范围0-180');
          return
        }
        if (shimen_from_val >= shimen_to_val) {
          alert('请输入正确的范围');
          return
        }

        that.ajaxFn({
          url: '/api/get_school_skill_upgrade_need',
          query: {
            from_lv: shimen_from_val,
            to_lv: shimen_to_val
          }
        },(data)=>{
          console.log('师门技能升级:',data)
          $(".item2_1 .shimen_exp").val(data.exp_sum)
          $(".item2_1 .shimen_money").val(data.cash_sum)
        })

      })

      // console.log(shimendata)
    },
    bangpai: function () {
      var that = this;

      let limitobj = {
        "201": {
            "name": "强身术",
            "end": 140
        },
        "202": {
            "name": "冥想",
            "end": 160
        },
        "203": {
            "name": "暗器技巧",
            "end": 160
        },
        "204": {
            "name": "打造技巧",
            "end": 160
        },
        "205": {
            "name": "裁缝技巧",
            "end": 160
        },
        "206": {
            "name": "中药医理",
            "end": 160
        },
        "207": {
            "name": "炼金术",
            "end": 160
        },
        "208": {
            "name": "烹饪技巧",
            "end": 160
        },
        "209": {
            "name": "追捕技巧",
            "end": 160
        },
        "210": {
            "name": "逃离技巧",
            "end": 160
        },
        "211": {
            "name": "养生之道",
            "end": 160
        },
        "212": {
            "name": "健身术",
            "end": 160
        },
        "216": {
            "name": "巧匠之术",
            "end": 160
        },
        "217": {
            "name": "熔炼技巧",
            "end": 160
        },
        "218": {
            "name": "灵石技巧",
            "end": 120
        },
        "230": {
            "name": "强壮",
            "end": 60
        },
        "231": {
            "name": "淬灵之术",
            "end": 160
        },
        "237": {
            "name": "神速",
            "end": 60
        },
        "239": {
            "name": "风之感应",
            "end": 20
        },
        "240": {
            "name": "雨之感应",
            "end": 20
        },
        "241": {
            "name": "雪之感应",
            "end": 20
        }
      }

      $("#bangpai").click(function () {
        var bangpai_fromVal = parseInt($(".bangpai_fromVal").val());
        var bangpai_toVal = parseInt($(".bangpai_toVal").val());
        var bangpai_type = $("#bpselect option:selected").val();
        var limit = limitobj[bangpai_type]? limitobj[bangpai_type].end: 160

        $(this).parents(".item").find(".result input").val('');
        nie.config.stats.url.addto("click=bangpai", "帮派技能计算");

        if (!fn.isNumber(bangpai_fromVal) || bangpai_fromVal < 0 || bangpai_fromVal > limit ) {
          alert('目前等级输入有误，等级范围0-' + limit);
          return
        }
        if (!fn.isNumber(bangpai_toVal) || bangpai_toVal < 0 || bangpai_toVal > limit ) {
          alert('目标等级输入有误，等级范围0-' + limit);
          return
        }
        if (bangpai_fromVal >= bangpai_toVal) {
          alert('请输入正确的范围');
          return
        }

        that.ajaxFn({
          url: '/api/get_life_skill_upgrade_need',
          query: {
            skill_id: bangpai_type,
            from_lv: bangpai_fromVal,
            to_lv: bangpai_toVal
          }
        },(data)=>{
          console.log('帮派技能计算:',data)
          $(".item2_2 #bangpai_jingyan").val(data.exp_sum)
          $(".item2_2 #bangpai_jinqian").val(data.cash_sum)
          $(".item2_2 #bangpai_banggong_need").val(data.req_bg)
          $(".item2_2 #bangpai_banggong_used").val(data.bg_sum)
        })

      })
    },
    qianyuandan: function () {
      var qianyuandandata = [{
        id: 0,
        exp: 0,
        money: 0
      },
      {
        id: 1,
        exp: 22341872,
        money: 4468371
      },
      {
        id: 2,
        exp: 27846728,
        money: 5569343
      },
      {
        id: 3,
        exp: 34534248,
        money: 6906847
      },
      {
        id: 4,
        exp: 42519680,
        money: 8503933
      },
      {
        id: 5,
        exp: 51918272,
        money: 10383652
      },
      {
        id: 6,
        exp: 62845272,
        money: 12569051
      },
      {
        id: 7,
        exp: 75415928,
        money: 15083183
      },
      {
        id: 8,
        exp: 75977600,
        money: 15195518
      },
      {
        id: 9,
        exp: 72201200,
        money: 14440238
      },

      ]

      function addSum(form, to) {
        var exp = 0,
          money = 0;
        for (var i = form; i <= to; i++) {
          //console.log(expdata[i])
          exp += parseInt(qianyuandandata[i]['exp'])
          money += parseInt(qianyuandandata[i]['money'])
        }
        return {
          'exp': exp,
          'money': money
        }
      }

      $("#qyd").click(function () {
        var qianyuandan_fromLevel = parseInt($(".qianyuandan_fromLevel").val()),
          qianyuandan_toLevel = parseInt($(".qianyuandan_toLevel").val());
        $(this).parents(".item").find(".result input").val('');
        nie.config.stats.url.addto("click=qyd", "乾元丹消耗计算");
        if (!fn.isNumber(qianyuandan_fromLevel) || qianyuandan_fromLevel > 9 ||
          !fn.isNumber(qianyuandan_toLevel) || qianyuandan_toLevel > 9 ||
          qianyuandan_toLevel < qianyuandan_fromLevel) {
          alert('等级输入有误');
          return
        }
        var result = addSum(qianyuandan_fromLevel + 1, qianyuandan_toLevel)

        $(".item2_10 .qianyuandan_needExp").val(result['exp'])
        $(".item2_10 .qianyuandan_needMoney").val(result['money'])
      })
    },
    shenqi: function () {
      $.each(shenqidata, function (idx, val) {

        $(".item2_12 .pecipe-list").append('<li data-id="' + idx + '">\
                    <h3>' + val.menpai + '</h3>\
                    <div class="recipe-shenqi l_Layout"></div>\
                </li>');
        //console.log(idx)
      })

      $(".item2_12 .pecipe-list").on("click", 'li h3', function () {
        var parent = $(this).parent("li");
        var id = parseInt(parent.data('id'));
        if (parent.hasClass("on")) {
          parent.removeClass("on");
        } else {
          parent.addClass("on");
          if (parent.hasClass('hasget')) return
          parent.addClass("hasget");
          var thisdata = shenqidata[id];
          var html = "<article>";
          html += "<div class='icon'>\
                        <img src='" + thisdata.icon + "' alt='icon'>\
                        <span>" + thisdata.shenqiname + "</span>\
                    </div>"

          $.each(thisdata.liupai, function (i, v) {
            html += "<h4>流派：" + v.mingcheng + "</h4>"
            var liupai_skill = v.skill.split('J');
            //console.log(liupai_skill)
            for (var n = 1; n < liupai_skill.length; n++) {
              var id = liupai_skill[n];
              var skillitem = shenqiskill[id];
              //console.log(skillitem)
              html += "<p><b>【" + skillitem['skill'] + "】</b></p><p>" + skillitem['skilldesc'] + "</p>"
            }
          })

          html += "</article>"
          parent.find('.recipe-shenqi').html(html);
        }
      })
    },
    zhsdaquan: function () {
      var tag = "xyq_summon_info";
      var version;
      var page = 1;
      var per_page = 10;
      var sjz = null;
      var sjzSort = [];
      var jny = {};
      var zhslist = $("#sect_list1 .pecipe-list");
      var html = '';
      Interface.fn.gsync_keys(tag, function (data) {
        //console.log(data);	
        version = data.version[0];
        Interface.fn.gsync_paged_list(tag, version, page, per_page, function (res) {
          //console.log(res.data[0].json_data);
          sjz = res.data[0].json_data.summon;
          jny = res.data[0].json_data.skill_desc;
          //console.log(jny);
          $.each(sjz, function (e, el) {
            el.id = e;
            if (el.carry_lv == '飞升') {
              el.carry_lv = '125' // 飞升的都是125级
            }
            if (e == '2348' || e == '2349' || e == '2354' || e == '2363' ||
              e == '2355' || e == '2356' || e == '2360' || e == '2361'
            ) {
              el.name = pplxName[e];
            }
            el.carry_lv = el.carry_lv.replace(/[^0-9]/ig, "");
            sjzSort.push(el);
          });

          sjzSort = sjzSort.sort(function (a, b) {
            return a.carry_lv - b.carry_lv //升序 默认
          });

          $.each(sjzSort, function (e, el) {
            zhslist.append('<li data-id="' + el.id + '"><h3>' + el.name + ' ' + el.carry_lv + '级</h3><div class="recipe-zhs l_Layout" id="cont_subsect_list1"></div></li>');
          })

        }, function (res) { });
      }, function (data) { });

      function jnDesc(val) {
        return jny[$.trim(val)].desc.replace(/[/#/a-zA-Z]/g, "")
      }

      function getSkillList(zhsdata, key, skill) {
        var skills = zhsdata[skill].split(',');
        html += skill == 'skill1' ? '<h4>物理型技能</h4>' : '<h4>法术型技能</h4>'
        html += '<table border="1" class="zhs_table"><tr><td width="8%">图标</td><td width="20%">技能名称</td><td width="72%">技能效果</td></tr>'

        $.each(skills, function (s1, skl1) {
          var txt = '';
          if (key == 'wxss') {
            if (s1 < 4 && s1 == 8) {
              txt = '<br>（天生技能）'
            } else {
              txt = '<br>（转生技能）'
            }
          } else if (key == 'sxss') {
            if (s1 < 3) {
              txt = '<br>（天生技能）'
            } else {
              txt = '<br>（转生技能）'
            }
          } else {
            if (s1 < 3) {
              txt = '<br>（天生技能）'
            } else if (s1 == 3) {
              txt = '<br>（转生技能）'
            } else {
              txt = '<br>（学习技能）'
            }
          }
          html += '<tr>\
                        <td><img alt="img" src="https://cbg-xyq.res.netease.com/images/skill/0' + skl1 + '.gif" /></td>\
                        <td>' + jny[skl1]['name'] + txt + '</td>\
                        <td>' + jnDesc(skl1) + '</td>\
                    </tr>'
        })
        html += '</table>'
        //if(skill == 'skill2') return
        //getSkillList(zhsdata, key, 'skill2'); 
      }
      //此处用宠物站的资源链接http://xyq.163.com/chongwu/
      var imgUrl = window.location.origin.indexOf('test') == -1 ?
        'https://xyq.res.netease.com/pc/zt/20220415152035/data/facesmall/' : 'https://test.nie.163.com/test_cdn/xyq/pc/zt/20220415152035/data/facesmall/'
      $(".item3_1 .pecipe-list").on("click", 'li h3', function () {
        var parent = $(this).parent("li");
        var id = parent.data('id');
        if (parent.hasClass("on")) {
          parent.removeClass("on");
        } else {
          parent.addClass("on");
          if (parent.hasClass('hasget')) return
          parent.addClass("hasget");
          html = "<article>";

          var zhsdata = sjz[id];
          // console.log(zhsdata)
          var key = '';
          if (wxssLocal.indexOf(zhsdata.name.trim()) != -1) { //五行神兽
            key = 'wxss';
          } else if (sxssLocal.indexOf(zhsdata.name.trim()) != -1) { //生肖神兽
            key = 'sxss';
          } else { //普通神兽
            key = 'ptss';
          }

          // 图标
          html += '<div class="icon"><img src="' + imgUrl + id + '.png"></div>';

          // 出现场景
          html += '<h4>出现场景</h4>';
          if (zhsdata['iType'] == 5) { //神兽
            html += $(".getsence ." + key).html();
          } else if (zhsdata['iType'] == 6) { //泡泡灵仙
            html += $(".getsence .pplx").html();
          } else { //普通召唤兽
            html += '<p>' + zhsdata.scene + '</p>';
          }

          // 技能  
          if (zhsdata['iType'] != 5) {
            html += (zhsdata['iType'] == 6 ? '<h4>天生技能</h4>' : '<h4>携带技能</h4>');
            html += '<table border="1" class="zhs_table"><tr><td width="8%">图标</td><td width="20%">技能名称</td><td width="72%">技能效果</td></tr>'
            var skills = zhsdata.skill1.split(',');
            if (zhsdata.skill_base) {
              skills = skills.concat(zhsdata.skill_base.split(','))
            }
            //console.log(skills)
            $.each(skills, function (s, skl) {
              //console.log(skl)
              //console.log(jny[skl])
              if (skl) {
                skl = $.trim(skl);
                html += '<tr>\
                                    <td><img alt="img" src="https://cbg-xyq.res.netease.com/images/skill/0' + skl + '.gif" /></td>\
                                    <td>' + jny[skl]['name'] + '</td>\
                                    <td>' + jnDesc(skl) + '</td>\
                                </tr>'
              }

            })
            html += '</table>'
          } else {
            getSkillList(zhsdata, key, 'skill1');
            getSkillList(zhsdata, key, 'skill2');
          }

          // 召唤兽资质
          html += '<h4>召唤兽资质</h4>'
          var p1, p2, p3, p4, p5, p6, p7, p8;
          if (zhsdata.id == '2411') {
            p1 = p2 = p3 = p4 = p5 = p6 = p7 = p8 = '?'
          } else if (zhsdata.iType == '5') {
            p1 = 1400;
            p2 = 1400;
            p3 = 4500;
            p4 = 2500;
            p5 = 1200;
            p6 = 1200;
            p7 = 1.2;
            p8 = '永生　五行：随机';
          } else {
            p1 = zhsdata.iStr.split(',')[0];
            p2 = zhsdata.iDef.split(',')[0];
            p3 = zhsdata.iCor.split(',')[0];
            p4 = zhsdata.iMag.split(',')[0];
            p5 = zhsdata.iDex.split(',')[0];
            p6 = zhsdata.iSpe.split(',')[0];
            p7 = zhsdata.grow.split(',')[0];
            p8 = zhsdata.iRes.split(',')[0];
          }
          html += '<p>攻击资质：' + p1 + '　防御资质：' + p2 + '　体力资质：' + p3 + '　法术资质：' + p4 + '　闪躲资质：' + p5 + '　速度资质：' + p6 + '　成长：' + p7 + '　寿命：' + p8 + '</p>'

          html += "</article>"

          parent.find('.recipe-zhs').html(html);

        }
      })
    },
    zhschangjing: function () {
      function limit(obj, lv) {
        var lower = parseInt(obj.level.split('-')[0])
        var upper = parseInt(obj.level.split('-')[1])
        //console.log(lv >= lower && lv <= upper)
        return lv >= lower && lv <= upper
      }
      var result = $(".item3_3 .scenelist");
      $("#zhsscene").click(function () {
        var changjinglv = parseInt($(".zhs-changjing").val());
        $(this).parents(".item").find(".result input").val('');
        nie.config.stats.url.addto("click=zhsscene", "召唤兽练级场景");
        if (!fn.isNumber(changjinglv) || changjinglv > 175) {
          alert('满经验等级输入有误');
          return
        }
        result.html('<dd><span>场景</span><span>经验(五人组队领双)</span></dd>');
        var scenelist = zhschangjingdata.filter(function (i) {
          return limit(i, changjinglv)
        })
        //console.log(scenelist)
        $.each(scenelist, function (n, v) {
          result.append('<dd><span>' + v.scene + '</span><span>' + v.exp + '</span></dd>')
        })
      })
    },
    zhsxiulian: function () {
      $("#zhsxiulian").click(function () {
        var xiulianformLv = parseInt($(".xiulianformLv").val());
        var xiuliantoLv = parseInt($(".xiuliantoLv").val());
        $(this).parents(".item").find(".result input").val('');
        nie.config.stats.url.addto("click=zhsxiulian", "召唤兽修炼计算");
        if (!fn.isNumber(xiulianformLv) || xiulianformLv > 25 ||
          !fn.isNumber(xiuliantoLv) || xiuliantoLv > 25 ||
          xiuliantoLv < xiulianformLv) {
          alert('修炼等级输入有误');
          return
        }

        var xiulianexp = zhsxiuliandata[xiuliantoLv] - zhsxiuliandata[xiulianformLv];
        var xiuliandengji = (xiuliantoLv * 5 + 20) > 65 ? (xiuliantoLv * 5 + 20) : 65;
        var xiulian100 = Math.ceil(xiulianexp / 760);
        $("#zhs-jingyan").val(xiulianexp);
        $("#zhs-dengji").val(xiuliandengji);
        $("#zhs-100").val(xiulian100);
      })
    },
    zhsshengji: function () {
      var that = this;
      var shengjidata = [];
      // 计算上一级到下一级的所需数据
      for (var i = 0; i < 180; i++) {
        // console.log(i)
        var yhl = parseInt(1000 * i + 1000);
        if (i < 150) {
          var exp = parseInt(50 * (i + 1) * (i + 1));
          shengjidata[i] = {
            id: i,
            exp: exp,
            yhl: exp / yhl
          }
        } else if (i >= 150 && i < 155) {
          var exp = parseInt((50 * (i + 1) * (i + 1)) * 2);
          shengjidata[i] = {
            id: i,
            exp: exp,
            yhl: exp / yhl
          }
        } else if (i >= 155 && i < 160) {
          var exp = parseInt((50 * (i + 1) * (i + 1)) * 3);
          shengjidata[i] = {
            id: i,
            exp: exp,
            yhl: exp / yhl
          }
        } else if (i >= 160 && i < 180) {
          var exp = parseInt(150 * (i + 1) * (i + 1));
          shengjidata[i] = {
            id: i,
            exp: exp,
            yhl: exp / yhl
          }
        }
      }

      function addSum(form, to) {
        var sum = 0;
        var sum_yhl = 0;
        for (var i = form; i < to; i++) {
          //console.log(expdata[i])
          sum += parseInt(shengjidata[i]['exp'])
          sum_yhl += shengjidata[i]['yhl']
        }
        return { sum: sum, sum_yhl: Math.ceil(sum_yhl) }
      }

      $("#zhsshengji").click(function () {
        var shengjiformLv = parseInt($(".shengjiformLv").val());
        var shengjitoLv = parseInt($(".shengjitoLv").val());
        $(this).parents(".item").find(".result input").val('');
        nie.config.stats.url.addto("click=zhsshengji", "召唤兽升级计算");

        if (!fn.isNumber(shengjiformLv) || shengjiformLv < 1 || shengjiformLv > 180 ) {
          alert('当前等级输入有误，等级范围1-180');
          return
        }

        if (!fn.isNumber(shengjitoLv) || shengjitoLv < 1 || shengjitoLv > 180 ) {
          alert('目标等级输入有误，等级范围1-180');
          return
        }

        if (shengjiformLv >= shengjitoLv) {
          alert('请输入正确的范围');
          return
        }

        // 月华露不变 页面计算
        $(".item3_6 #zhs-yhl").val(addSum(shengjiformLv, shengjitoLv)['sum_yhl'])

        that.ajaxFn({
          url: '/api/get_pet_upgrade_need_exp',
          query: {
            from_lv: shengjiformLv,
            to_lv: shengjitoLv
          }
        },(data)=>{
          console.log('召唤兽升级计算:',data)
          $(".item3_6 #zhs-shengji").val(data.exp)
        })

      })
      //console.log(shengjidata)
    },
  };
  fn.init();
});