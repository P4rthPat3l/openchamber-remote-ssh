# A real OpenSSH server for the tests. The harness gives it a port and mounts the keys at /keys.
FROM alpine:3.22
RUN apk add --no-cache openssh bash fish vim coreutils \
  && ssh-keygen -A \
  && adduser -D -s /bin/bash deploy && passwd -u deploy \
  && adduser -D -s /bin/bash admin && echo 'admin:correct horse' | chpasswd \
  && adduser -D -s /usr/bin/fish fisher && passwd -u fisher \
  && mkdir -p "/srv/it's here"
# sshd takes the first value it finds, so these replace the packaged settings.
RUN printf 'Include /etc/ssh/sshd_config.d/*.conf\nPasswordAuthentication yes\nAuthorizedKeysFile /keys/authorized_keys\nStrictModes no\nLogLevel VERBOSE\nPerSourcePenalties no\nSubsystem sftp internal-sftp\n' > /etc/ssh/sshd_config
# What Files has to cope with.
RUN mkdir -p "/srv/files/sub/inner" /srv/files/Beta /srv/files/empty /srv/files/locked /srv/many /home/deploy/projects \
  && cd /srv/files \
  && printf 'first line\nna\303\257ve \360\237\230\200 text\n' > notes.txt \
  && printf 'PK\000\001' > archive.bin \
  && printf 'caf\351\n' > latin1.txt \
  && seq 400 | sed 's/^/entry /' > long.log \
  && touch file2 file10 Alpha .hidden "with space" "it's \"quoted\"" -- -dash \
  && head -c 1048576 /dev/zero | tr '\000' 'a' > exact.txt \
  && head -c 1048577 /dev/zero | tr '\000' 'a' > over.txt \
  && echo inside > sub/inside.txt \
  && ln -s sub folder-link && ln -s notes.txt file-link && ln -s nowhere dangling && mkfifo pipe \
  && chmod 700 locked && echo secret > locked/secret.txt \
  && cd /srv/many && seq 5001 | xargs touch
