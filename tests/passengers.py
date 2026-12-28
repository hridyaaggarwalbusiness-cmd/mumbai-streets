"""Exercise real driver actions in offline Chromium, including reload and save transfer."""
from pathlib import Path
import argparse, tempfile
from playwright.sync_api import sync_playwright

def exercise(p):
    errors=[]
    p.on("pageerror",lambda e:errors.append(str(e)))
    p.on("request",lambda r:errors.append(r.url) if r.url.startswith("http") else None)
    def start():
        p.goto((Path(__file__).resolve().parents[1]/"index.html").as_uri()+"#still")
        p.wait_for_function("window.G",timeout=120000)
        p.evaluate("""()=>{
          window.s=G.shift;
          window.tick=n=>{for(let i=0;i<n;i++)G.update(1/30);s.render()};
          window.until=(stage,delay=0)=>{
            for(let i=0;i<1500;i++){
              if(s.phase===stage&&s.age>=delay){s.render();return;}
              G.update(1/30);
            }
            throw Error("Expected "+stage+", got "+s.phase+" at "+s.z);
          };
          window.drive=dest=>{
            for(let i=0;i<3000;i++){
              const gap=dest-s.z,v=s.v;
              if(Math.abs(gap)<.68&&Math.abs(v)<.35||s.phase==='REQUESTED'||s.phase==='ARRIVED')break;
              const braking=gap<=v*v/20+.15;
              G.controls.w=!braking&&v<9;
              G.controls.s=braking&&v>.16;
              G.update(1/30);
            }
            G.controls.w=G.controls.s=false;tick(14);
          };s.render()
        }""")
    def cmd(keys):
        for k in keys:
            p.keyboard.press(k)
            p.evaluate("tick(1)")
    ev=p.evaluate
    start()
    ev("drive(18)")
    assert ev("s.phase==='REQUESTED' && s.ride.count===3")
    cmd("nkb")
    ev("until('BOARDING',.55)")
    assert ev("s.ride.fixed===34 && s.meter.amount===34")
    def changes():
        for k in "381927":
            cmd(k)
            assert ev("s.anim.actors.filter(o=>o.visible).length===3")
    ev("window.originZ=s.z;G.controls.w=true")
    changes()
    assert ev("s.z===originZ")
    ev("G.controls.w=false;until('ON_TRIP');tick(3)")
    changes()
    ev("drive(s.ride.to.z);until('PAYMENT',.4)")
    changes()
    assert ev("s.meter.status==='STOPPED' && s.meter.amount===34")
    ev("until('EXITING',.25);window.paid=s.money.data.savings")
    changes()
    assert ev("s.money.data.rides===1 && s.money.data.savings===paid && paid===500+s.summary.total")
    ev("until('AVAILABLE',.4);s.render()")
    assert ev("s.meter.status==='VACANT' && s.money.data.completed===1")
    print("Cash, counteroffer, group, lock, cameras and weather in four phases passed.",flush=True)
    paid=ev("paid")
    p.reload()
    start()
    assert ev("s.money.data.savings")==paid and ev("s.money.data.rides")==1
    cmd("9")
    ev("drive(18)")
    cmd("q")
    ev("tick(190);drive(32);until('REQUESTED')")
    cmd("e")
    ev("until('ON_TRIP');tick(1080)")
    assert ev("s.ride.waitFee===2 && s.ride.total===33")
    cmd("7")
    ev("drive(s.ride.to.z);until('PAYMENT')")
    assert ev("s.ride.total===38 && s.ride.extras===7 && s.ride.waitFee===2")
    ev("until('AVAILABLE',.4);s.render()")
    assert ev("s.money.data.completed===2 && s.money.data.upi===s.summary.total")
    print("Reload, rejection and metered UPI with weather lock and waiting passed.",flush=True)
    cmd("r")
    ev("drive(18)")
    cmd("e")
    ev("until('BOARDING')")
    cmd("x")
    ev("until('AVAILABLE',.55)")
    assert ev("s.money.data.cancelled===1 && s.money.data.completed===2")
    cmd(["Tab"])
    assert ev("s.panel")
    ev("window.hold=s.clock;tick(90)")
    assert ev("s.clock===hold")
    with tempfile.TemporaryDirectory() as td:
        path=Path(td)/"saved.json"
        with p.expect_download() as dl:
            p.locator('[data-act=export]').click()
        dl.value.save_as(path)
        ev("window.balance=s.money.data.savings;s.action('fuel');s.render()")
        assert ev("s.money.data.fuel===3 && s.money.data.savings<balance")
        ev("s.action('end');s.action('start');s.render()")
        assert ev("s.money.data.day===2&&s.money.data.rides===0&&s.money.data.completed===2")
        cmd(["Tab"])
        with p.expect_file_chooser() as choice:
            p.locator('[data-act=import]').click()
        choice.value.set_files(path)
        p.wait_for_function("s.money.data.day===1")
        assert ev("s.money.data.savings===balance&&s.money.data.cancelled===1")
    assert not errors,errors
    print("Cancellation, dashboard pause, fuel, shifts, export/import and offline checks passed.",flush=True)

if __name__=="__main__":
    cli=argparse.ArgumentParser()
    cli.add_argument("--chromium")
    args=cli.parse_args()
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=args.chromium,args=["--enable-unsafe-swiftshader"])
        exercise(b.new_page(offline=True,accept_downloads=True,viewport={"width":960,"height":540}))
        b.close()
