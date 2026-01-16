package config

import (
	"flag"
	"os"
)

type Config struct {
	Port      string
	Env       string
	SecretKey string
	DB        struct {
		DSN          string
		MaxOpenConns int
		MaxIdleConns int
		MaxIdleTime  string
	}
	Cache struct {
		CSN string
	}
}

func Init() *Config {
	var cfg Config

	port := os.Getenv("API_PORT")
	if port == "" {
		port = "4000"
	}

	env := os.Getenv("ENV")
	if env == "" {
		env = "development"
	}

	jwtSecret := os.Getenv("JWT_SECRET")
	if jwtSecret == "" {
		jwtSecret = "jwtSecretKeyForThePlatformAuditor"
	}

	dsn := os.Getenv("DSN")
	if dsn == "" {
		dsn = "postgresql://lnDevUser:topSecret53!@localhost:5432/lucky-numbers?sslmode=disable"
	}

	csn := os.Getenv("CSN")
	if csn == "" {
		csn = "redis://localhost:6379/0"
	}

	flag.StringVar(&cfg.Port, "port", port, "HTTP Server port")
	flag.StringVar(&cfg.Env, "env", env, "Environment (development|staging|production)")
	flag.StringVar(&cfg.SecretKey, "jwt-secret", jwtSecret, "JWT 32 character secret key")

	flag.StringVar(&cfg.DB.DSN, "dsn", dsn, "Postgres DSN")
	flag.IntVar(&cfg.DB.MaxOpenConns, "db-max-open-conns", 25, "Postgres max open connections")
	flag.IntVar(&cfg.DB.MaxIdleConns, "db-max-idle-conns", 25, "Postgres max idle connections")
	flag.StringVar(&cfg.DB.MaxIdleTime, "db-max-idle-time", "15m", "Postgres max connection idle time")

	flag.StringVar(&cfg.Cache.CSN, "csn", csn, "Redis connection string")

	flag.Parse()

	return &cfg
}
