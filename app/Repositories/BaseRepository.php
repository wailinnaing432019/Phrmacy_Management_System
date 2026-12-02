<?php

namespace App\Repositories;

use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;

abstract class BaseRepository implements BaseRepositoryInterface
{
    /**
     * The model class handled by this repository.
     */
    abstract protected function model(): Model;

    public function query(): Builder
    {
        return $this->model()->newQuery();
    }

    public function all(array $columns = ['*']): Collection
    {
        return $this->query()->get($columns);
    }

    public function paginate(int $perPage = 15, array $columns = ['*']): LengthAwarePaginator
    {
        return $this->query()->paginate($perPage, $columns);
    }

    public function find(int|string $id, array $columns = ['*']): ?Model
    {
        return $this->query()->find($id, $columns);
    }

    public function findOrFail(int|string $id, array $columns = ['*']): Model
    {
        return $this->query()->findOrFail($id, $columns);
    }

    public function create(array $attributes): Model
    {
        return $this->query()->create($attributes);
    }

    public function update(Model $model, array $attributes): Model
    {
        $model->update($attributes);

        return $model->refresh();
    }

    public function delete(Model $model): bool
    {
        return (bool) $model->delete();
    }

    public function restore(Model $model): bool
    {
        if (! method_exists($model, 'restore')) {
            return false;
        }

        return (bool) $model->restore();
    }

    public function forceDelete(Model $model): bool
    {
        if (! method_exists($model, 'forceDelete')) {
            return false;
        }

        return (bool) $model->forceDelete();
    }

    public function count(): int
    {
        return $this->query()->count();
    }

    /**
     * Case-insensitive LIKE operator for the active database driver.
     */
    protected function likeOperator(): string
    {
        return DB::getDriverName() === 'pgsql' ? 'ilike' : 'like';
    }

    /**
     * Search a numeric column using LIKE/ILIKE safely on both MySQL and PostgreSQL.
     */
    protected function orWhereNumericLike(Builder $query, string $column, string $search): Builder
    {
        if (DB::getDriverName() === 'pgsql') {
            return $query->orWhereRaw("CAST({$column} AS TEXT) ILIKE ?", ["%{$search}%"]);
        }

        return $query->orWhere($column, 'like', "%{$search}%");
    }
}
