'use client';

import { useQuery } from '@tanstack/react-query';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import { Icons } from '@/components/icons';
import { LoadingButton } from '@/components/ui/loading-button';
import { cn } from '@/lib/utils';
import { FileRecord } from '../api/types';
import { formatSize } from '../api/service';
import { filesQueryOptions, useDeleteFile, useDownloadFile } from '../api/queries';
import { ShareFileDialog } from './share-file-dialog';
import { parseNaiveUtc } from '@/lib/naive-utc';

function formatDate(iso: string) {
  return parseNaiveUtc(iso).toLocaleString();
}

type FileVisual = {
  icon: keyof typeof Icons;
  chip: string;
};

/** Token-coloured icon tile by MIME type / extension (no hardcoded colours). */
function fileVisual(file: FileRecord): FileVisual {
  const mime = (file.type ?? '').toLowerCase();
  const ext = file.name.includes('.') ? file.name.split('.').pop()!.toLowerCase() : '';

  if (mime.startsWith('image/') || ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg'].includes(ext)) {
    return { icon: 'media', chip: 'orbit-chip-violet' };
  }
  if (
    mime.startsWith('audio/') ||
    mime.startsWith('video/') ||
    ['mp3', 'wav', 'mp4', 'mov'].includes(ext)
  ) {
    return { icon: mime.startsWith('audio/') ? 'music' : 'media', chip: 'orbit-chip-violet' };
  }
  if (mime === 'application/pdf' || ext === 'pdf') {
    return { icon: 'fileTypePdf', chip: 'orbit-chip-rose' };
  }
  if (
    mime.includes('zip') ||
    mime.includes('compressed') ||
    ['zip', 'rar', '7z', 'tar', 'gz'].includes(ext)
  ) {
    return { icon: 'fileZip', chip: 'orbit-chip-amber' };
  }
  if (['xls', 'xlsx', 'csv'].includes(ext)) {
    return { icon: 'fileTypeXls', chip: 'orbit-chip-mint' };
  }
  if (['js', 'jsx', 'ts', 'tsx', 'py', 'json', 'css', 'html'].includes(ext)) {
    return { icon: 'code', chip: 'orbit-chip-amber' };
  }
  if (mime.startsWith('text/') || ['doc', 'docx', 'txt', 'md', 'rtf'].includes(ext)) {
    return { icon: 'fileTypeDoc', chip: 'orbit-chip-cyan' };
  }
  return { icon: 'page', chip: 'orbit-chip-cyan' };
}

export function FileList() {
  // Plain useQuery (not suspense): useSuspenseQuery errors server-side on the
  // relative '/api/files' fetch, which breaks the streamed boundary (React
  // #419) and leaves the page stuck on the loading fallback.
  const { data: files = [], isPending, isError, error, refetch } = useQuery(filesQueryOptions());
  const remove = useDeleteFile();
  const download = useDownloadFile();

  if (isPending) {
    return <div className='text-muted-foreground text-sm'>Loading files…</div>;
  }

  if (isError) {
    return (
      <Empty className='glass orbit-panel orbit-card border-0 py-16'>
        <EmptyHeader>
          <EmptyMedia variant='icon' className='glass orbit-pill size-12'>
            <Icons.warning className='text-destructive size-6' />
          </EmptyMedia>
          <EmptyTitle>Failed to load files</EmptyTitle>
          <EmptyDescription>
            {error instanceof Error ? error.message : 'Something went wrong.'}
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button variant='outline' size='sm' onClick={() => refetch()}>
            Try again
          </Button>
        </EmptyContent>
      </Empty>
    );
  }

  return (
    <div className='glass orbit-panel orbit-card overflow-hidden p-1 sm:p-2'>
      <Table>
        <TableHeader>
          <TableRow className='hover:bg-transparent'>
            <TableHead className='text-muted-foreground text-[0.6875rem] font-medium tracking-[0.14em] uppercase'>
              Name
            </TableHead>
            <TableHead className='text-muted-foreground text-[0.6875rem] font-medium tracking-[0.14em] uppercase'>
              Size
            </TableHead>
            <TableHead className='text-muted-foreground text-[0.6875rem] font-medium tracking-[0.14em] uppercase'>
              Uploaded at
            </TableHead>
            <TableHead className='text-muted-foreground text-right text-[0.6875rem] font-medium tracking-[0.14em] uppercase'>
              Actions
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {files.length === 0 && (
            <TableRow className='hover:bg-transparent'>
              <TableCell colSpan={4}>
                <Empty className='border-0 py-10'>
                  <EmptyHeader>
                    <EmptyMedia variant='icon' className='glass orbit-pill size-12'>
                      <Icons.upload className='text-primary size-6' />
                    </EmptyMedia>
                    <EmptyTitle className='orbit-display tracking-tight'>
                      No files uploaded yet
                    </EmptyTitle>
                    <EmptyDescription>
                      Upload a file to share it with the workspace.
                    </EmptyDescription>
                  </EmptyHeader>
                </Empty>
              </TableCell>
            </TableRow>
          )}
          {files.map((file: FileRecord) => {
            const visual = fileVisual(file);
            const Icon = Icons[visual.icon];
            return (
              <TableRow key={file.id} className='orbit-file-row border-border/40'>
                <TableCell className='font-medium'>
                  <div className='flex items-center gap-3'>
                    <span
                      aria-hidden='true'
                      className={cn(
                        'orbit-chip inline-flex size-9 shrink-0 items-center justify-center rounded-xl',
                        visual.chip
                      )}
                    >
                      <Icon className='size-4' />
                    </span>
                    <span className='truncate'>{file.name}</span>
                  </div>
                </TableCell>
                <TableCell className='text-muted-foreground tabular-nums'>
                  {formatSize(file.size)}
                </TableCell>
                <TableCell className='text-muted-foreground'>
                  {formatDate(file.created_at)}
                </TableCell>
                <TableCell className='text-right'>
                  <div className='flex justify-end gap-2'>
                    <ShareFileDialog file={file} />
                    <LoadingButton
                      variant='outline'
                      size='sm'
                      className='hover:border-primary/50 hover:text-primary'
                      loading={download.isPending}
                      onClick={() => download.mutate(file)}
                    >
                      <Icons.download className='mr-1.5 h-4 w-4' />
                      Download
                    </LoadingButton>
                    <Button
                      variant='destructive'
                      size='sm'
                      onClick={() => remove.mutate(file.id)}
                      disabled={remove.isPending}
                    >
                      <Icons.trash className='mr-1.5 h-4 w-4' />
                      Delete
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
