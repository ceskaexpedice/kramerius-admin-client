FROM httpd:2.4

RUN apt-get update \
    && apt-get install -y --no-install-recommends gettext-base wget \
    && rm -rf /var/lib/apt/lists/* \
    && if ! grep -Eq '^[[:space:]]*LoadModule[[:space:]]+rewrite_module[[:space:]]' /usr/local/apache2/conf/httpd.conf; then printf '\nLoadModule rewrite_module modules/mod_rewrite.so\n' >> /usr/local/apache2/conf/httpd.conf; fi \
    && printf '\nIncludeOptional conf/extra/admin-client-spa.conf\nIncludeOptional conf/vhosts-rendered/*.conf\n' >> /usr/local/apache2/conf/httpd.conf

COPY ./dist/kramerius-admin-client/browser/ /usr/local/apache2/htdocs/
COPY ./apache-spa.conf /usr/local/apache2/conf/extra/admin-client-spa.conf
COPY ./apache-entrypoint.sh /usr/local/bin/apache-entrypoint.sh

RUN chmod +x /usr/local/bin/apache-entrypoint.sh \
    && mkdir -p /usr/local/apache2/htdocs/assets/shared

ENTRYPOINT ["apache-entrypoint.sh"]
CMD ["httpd-foreground"]
