import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { request } from '@/lib/api';

/* ------------------------------------------------------------- public -- */

export interface TvEpisodeRef {
  id: string;
  title: string;
  description: string;
  show: { id: string; title: string; slug: string } | null;
  playbackUrl: string;
  thumbnailUrl: string;
  durationSec: number;
}

export interface TvSlot {
  id: string;
  startsAt: string;
  endsAt: string;
  show: { id: string; title: string; slug: string; host: string; artworkUrl: string } | null;
  episode: { id: string; title: string; thumbnailUrl: string } | null;
}

export interface TvAiring {
  kind: 'programme' | 'filler';
  episode: TvEpisodeRef;
  startedAt: string;
  until: string;
}

export interface TvNow {
  serverNow: string;
  airing: TvAiring | null;
  slot: TvSlot | null;
  next: TvSlot | null;
  until: string;
}

export const tvApi = {
  now: () => request<TvNow>('get', '/tv/now'),
  guide: (from: Date, to: Date) =>
    request<TvSlot[]>('get', '/tv/guide', undefined, {
      from: from.toISOString(),
      to: to.toISOString(),
    }),
};

export function useGuide(from: Date, to: Date) {
  return useQuery({
    queryKey: ['tv', 'guide', from.toISOString(), to.toISOString()],
    queryFn: () => tvApi.guide(from, to),
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  });
}

/* -------------------------------------------------------------- staff -- */

export type EpisodeStatus = 'uploading' | 'processing' | 'ready' | 'error';

export interface AdminShow {
  id: string;
  title: string;
  slug: string;
  description: string;
  host: string;
  artworkUrl: string;
  active: boolean;
}

export interface AdminEpisode {
  id: string;
  show: string | null;
  title: string;
  description: string;
  source: 'stream' | 'url';
  status: EpisodeStatus;
  error: string;
  filler: boolean;
  durationSec: number;
  playbackUrl: string;
  thumbnailUrl: string;
  createdAt: string;
}

export interface AdminTemplate {
  id: string;
  show: string;
  weekdays: number[];
  time: string;
  durationMin: number;
  active: boolean;
}

export interface AdminOverview {
  streamConfigured: boolean;
  utcOffsetMin: number;
  shows: AdminShow[];
  episodes: AdminEpisode[];
  templates: AdminTemplate[];
}

export interface AdminSlot {
  id: string;
  startsAt: string;
  endsAt: string;
  show: string | null;
  episode: string | null;
  fromGrid: boolean;
}

export type NewEpisode = {
  show: string | null;
  title: string;
  description?: string;
  filler: boolean;
} & (
  | { method: 'upload'; sizeBytes: number }
  | { method: 'copy'; url: string }
  | { method: 'url'; url: string; durationSec: number; thumbnailUrl?: string }
);

export type TemplateInput = Omit<AdminTemplate, 'id'>;

const ADMIN = ['tv', 'admin'] as const;

export function useTvAdmin() {
  return useQuery({
    queryKey: ADMIN,
    queryFn: () => request<AdminOverview>('get', '/tv/admin'),
    /* Episodes move from uploading to ready on their own; keep up while any do. */
    refetchInterval: (query) =>
      query.state.data?.episodes.some((e) => e.status === 'uploading' || e.status === 'processing')
        ? 15_000
        : false,
  });
}

export function useTvSlots(days = 7) {
  return useQuery({
    queryKey: [...ADMIN, 'slots', days],
    queryFn: () => request<AdminSlot[]>('get', '/tv/admin/slots', undefined, { days }),
  });
}

/** Every staff write refreshes the whole TV admin view and the public guide. */
function useTvWrite<I, O>(fn: (input: I) => Promise<O>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSettled: () => client.invalidateQueries({ queryKey: ['tv'] }),
  });
}

export const useCreateShow = () =>
  useTvWrite((input: Partial<AdminShow>) => request<AdminShow>('post', '/tv/admin/shows', input));
export const useDeleteShow = () =>
  useTvWrite((id: string) => request('delete', `/tv/admin/shows/${id}`));

export const useCreateEpisode = () =>
  useTvWrite((input: NewEpisode) =>
    request<{ episode: AdminEpisode; uploadUrl: string | null }>(
      'post',
      '/tv/admin/episodes',
      input,
    ),
  );
export const useUpdateEpisode = () =>
  useTvWrite(({ id, ...changes }: { id: string; filler?: boolean; show?: string | null }) =>
    request<AdminEpisode>('patch', `/tv/admin/episodes/${id}`, changes),
  );
export const useRefreshEpisode = () =>
  useTvWrite((id: string) => request<AdminEpisode>('post', `/tv/admin/episodes/${id}/refresh`));
export const useDeleteEpisode = () =>
  useTvWrite((id: string) => request('delete', `/tv/admin/episodes/${id}`));

export const useSaveTemplate = () =>
  useTvWrite(({ id, ...input }: TemplateInput & { id?: string }) =>
    id
      ? request<AdminTemplate>('put', `/tv/admin/templates/${id}`, input)
      : request<AdminTemplate>('post', '/tv/admin/templates', input),
  );
export const useDeleteTemplate = () =>
  useTvWrite((id: string) => request('delete', `/tv/admin/templates/${id}`));

export const useCreateSlot = () =>
  useTvWrite((input: { episode: string; startsAt: string; endsAt?: string }) =>
    request('post', '/tv/admin/slots', input),
  );
export const useDeleteSlot = () =>
  useTvWrite((id: string) => request('delete', `/tv/admin/slots/${id}`));
