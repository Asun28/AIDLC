#!/bin/sh
# Card T1-TEXT-PILOT-BOUNDARY. pilot-boundary.ts starts it as root of new user, mount, pid and IPC namespaces:
# pilot-boundary.sh <run> <tools> <names> [NAME=value...] <command> [arg...]. Of the host files the command sees /work (the run), /tools read-only, /usr without /usr/local, and the /etc allowlist.
set -eu
run=$1 tools=$2 names=$3; shift 3
for n in $(echo "$names" | tr ',' ' '); do
  if v=$(printenv "$n"); then set -- "$n=$v" "$@"; fi
done
cd "$tools"  # a tools path under /tmp stays reachable as . after the next mount
mount -t tmpfs -o mode=755 pilot /tmp  # over /tmp of this mount namespace only
mkdir /tmp/tools; mount --no-canonicalize --bind . /tmp/tools; mount -o remount,bind,ro /tmp/tools
cd /tmp
mkdir -p usr etc dev proc tmp work old mnt/wsl
ln -s usr/bin bin; ln -s usr/lib lib; ln -s usr/lib64 lib64; ln -s usr/sbin sbin
mount --rbind /usr usr; mount -t tmpfs pilot usr/local; mount -t tmpfs pilot usr/lib/modules  # locally installed files, kernel modules
for e in passwd group hosts nsswitch.conf ld.so.cache ld.so.conf ld.so.conf.d ssl/certs ca-certificates alternatives; do  # the /etc allowlist
  if [ -d "/etc/$e" ]; then mkdir -p "etc/$e"; else touch "etc/$e"; fi; mount --bind "/etc/$e" "etc/$e"
done
ln -s /mnt/wsl/resolv.conf etc/resolv.conf
mount -t tmpfs -o mode=755 dev dev  # a private /dev: device nodes, /dev/shm and ptys of this run only
for d in null zero full random urandom tty; do touch dev/$d; mount --bind /dev/$d dev/$d; done
mkdir dev/shm dev/pts; mount -t devpts -o newinstance,ptmxmode=0666 devpts dev/pts; ln -s pts/ptmx dev/ptmx; ln -s /proc/self/fd dev/fd
touch mnt/wsl/resolv.conf; mount --bind /mnt/wsl/resolv.conf mnt/wsl/resolv.conf  # WSL links /etc/resolv.conf here
mount --bind "$run" work
pivot_root . old
cd /
mount -t proc proc /proc  # umount reads /proc
umount -l /old; rmdir /old
mount -t tmpfs tmpfs /tmp
cd /work/repo
# The worker runs as uid 1000 of a nested user namespace: no capability, and every mount above is locked.
exec /usr/bin/unshare --map-user=1000 --map-group=1000 /usr/bin/env -i "$@"
