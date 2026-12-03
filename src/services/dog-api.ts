import { HttpClient } from '@angular/common/http';
import { DOCUMENT } from '@angular/common';
import { inject, Injectable } from '@angular/core';

export interface DogInput {
  name: string;
  subBreeds: string[];
}

export interface Dog extends DogInput {
  id: string;
}

export interface DogPage {
  items: DogResponse[];
  total: number;
}

interface DogResponse {
  id: string;
  name: string;
  subBreeds: string[] | null;
}

@Injectable({ providedIn: 'root' })
export class DogApi {
  private readonly http = inject(HttpClient);
  private readonly apiOrigin =
    inject(DOCUMENT).querySelector<HTMLMetaElement>('meta[name="dog-api-origin"]')?.content ?? '';
  private readonly url = `${this.apiOrigin}/api/v1/dogs`;

  list(page: number, limit: number, search: string) {
    return this.http.get<DogPage>(this.url, { params: { page, limit, search } });
  }

  create(dog: DogInput) {
    return this.http.post<Dog>(this.url, dog);
  }

  update(name: string, dog: DogInput) {
    return this.http.put<Dog>(this.url, dog, { params: { name } });
  }

  delete(name: string) {
    return this.http.delete<void>(this.url, { params: { name } });
  }
}
