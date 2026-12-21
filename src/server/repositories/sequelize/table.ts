import "server-only";
import type { Model, ModelStatic, Order, WhereOptions } from "sequelize";
import type { Id } from "../../models";
import type { Repository } from "../contracts";

/**
 * 표 하나의 sequelize 구현 — 글 · 댓글 · 앨범 · 사진이 같이 씁니다(DAY 52~53의 findAll · findByPk · create · update · destroy).
 *   toEntity : 모델 행 → 응답 모양(날짜는 ISO 글자)
 *   order    : 목록 차례 — models의 order와 같은 뜻(새것이 앞이면 created_at DESC, id DESC)
 * 만들고 고친 뒤에는 다시 읽습니다(reload) — MySQL TIMESTAMP는 초까지라, 다시 읽어야 다음 조회와 같은 값입니다.
 */
export function createSequelizeRepository<M extends Model, T, Create extends object, Patch extends object, Filter extends object>(
  model: ModelStatic<M>,
  toEntity: (row: M) => T,
  order: Order,
): Repository<T, Create, Patch, Filter> & { removeWhere(where: WhereOptions): Promise<void> } {
  /** 필터에서 값이 있는 칸만 WHERE로 — { userId: 2 } → WHERE user_id = 2 */
  const whereOf = (filter: Filter | undefined): WhereOptions =>
    Object.fromEntries(Object.entries(filter ?? {}).filter(([, value]) => value !== undefined));

  return {
    async list(filter) {
      const rows = await model.findAll({ where: whereOf(filter), order });
      return rows.map(toEntity);
    },

    async get(id: Id) {
      const row = await model.findByPk(id);
      return row ? toEntity(row) : null;
    },

    async create(values, actorId) {
      // 만든 사람 · 고친 사람 기록 열(DAY 45) — 입력값에 더해 넣음
      const row = await model.create({ ...values, createdBy: actorId, updatedBy: actorId } as unknown as M["_creationAttributes"]);
      await row.reload();
      return toEntity(row);
    },

    async update(id, patch, actorId) {
      const row = await model.findByPk(id);
      if (!row) return null;
      await row.update({ ...patch, updatedBy: actorId } as Partial<M["_attributes"]>);
      await row.reload();
      return toEntity(row);
    },

    async remove(id) {
      await model.destroy({ where: { id } as WhereOptions });
    },

    async removeWhere(where) {
      await model.destroy({ where });
    },
  };
}
