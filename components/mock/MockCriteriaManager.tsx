import { active } from "@/lib/mock/selectors";
import { useData } from "./MockProvider";
export default function MockCriteriaManager() {
  const {
    data,
    update
  } = useData();
  const list = active(data);
  function save(name: string, id?: number) {
    name = name.trim();
    if (!name || list.some(c => c.name === name && c.id !== id)) return alert("비어 있거나 중복된 이름입니다.");
    return update(d => {
      if (id) d.criteria.find(c => c.id === id)!.name = name;else d.criteria.push({
        id: d.nextId++,
        name,
        isActive: true
      });
    });
  }
  return <section>
 {list.map(c => <form key={c.id + ":" + c.name} className="row" onSubmit={e => {
      e.preventDefault();
      save(String(new FormData(e.currentTarget).get("criterion")), c.id);
    }}>
 <label style={{
        flex: 1
      }}><input aria-label={c.name + " 이름"} required name="criterion" defaultValue={c.name} /></label>
 <button>수정</button><button type="button" onClick={() => {
        if (confirm(c.name + " 기준을 삭제할까요? 과거 메모의 평점은 유지됩니다.")) update(d => {
          d.criteria.find(x => x.id === c.id)!.isActive = false;
        });
      }}>삭제</button></form>)}
 <form onSubmit={e => {
      e.preventDefault();
      if (save(String(new FormData(e.currentTarget).get("criterion")))) e.currentTarget.reset();
    }}><label>새 평가 기준<input name="criterion" required placeholder="예: 위생" /></label><button className="primary">기준 추가</button></form>
 </section>;
}
