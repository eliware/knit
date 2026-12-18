function enforceMysqlTlsCertificatePolicy(ssl) {
  if (ssl.rejectUnauthorized === false || ssl.verifyIdentity === false) {
    throw new Error("MYSQL_SSL TLS certificate checks must remain enabled");
  }
}

export default enforceMysqlTlsCertificatePolicy;
