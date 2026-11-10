package com.example.cinem.catalog.dto;

import com.example.cinem.catalog.entity.AgeRating;
import com.example.cinem.catalog.entity.MovieStatus;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.util.List;

/** Body for create and update. {@code status} is used on create only. */
public record MovieRequest(
        @NotBlank(message = "Tên phim không được để trống.")
        @Size(max = 255, message = "Tên phim tối đa 255 ký tự.")
        String title,

        String synopsis,

        @NotNull(message = "Thời lượng không được để trống.")
        @Min(value = 1, message = "Thời lượng phải từ 1 đến 300 phút.")
        @Max(value = 300, message = "Thời lượng phải từ 1 đến 300 phút.")
        Integer durationMinutes,

        @NotNull(message = "Ngày khởi chiếu không được để trống.")
        LocalDate releaseDate,

        @NotEmpty(message = "Phải chọn ít nhất một thể loại.")
        List<@NotNull(message = "Mã thể loại không hợp lệ.") Integer> genreIds,

        @NotEmpty(message = "Phải chọn ít nhất một định dạng.")
        List<@NotNull(message = "Định dạng không hợp lệ.")
              @Pattern(regexp = "2D|3D|IMAX", message = "Định dạng phải là 2D, 3D hoặc IMAX.") String> formats,

        @NotNull(message = "Độ tuổi không được để trống.")
        AgeRating ageRating,

        @Size(max = 50, message = "Ngôn ngữ tối đa 50 ký tự.")
        String language,

        @Size(max = 50, message = "Phụ đề tối đa 50 ký tự.")
        String subtitle,

        @Size(max = 255, message = "Đạo diễn tối đa 255 ký tự.")
        String director,

        String castMembers,

        @Size(max = 500, message = "Đường dẫn poster tối đa 500 ký tự.")
        @Pattern(regexp = "^https?://\\S+$", message = "Đường dẫn poster phải bắt đầu bằng http:// hoặc https://.")
        String posterUrl,

        @Size(max = 500, message = "Đường dẫn backdrop tối đa 500 ký tự.")
        @Pattern(regexp = "^https?://\\S+$", message = "Đường dẫn backdrop phải bắt đầu bằng http:// hoặc https://.")
        String backdropUrl,

        @Size(max = 500, message = "Đường dẫn trailer tối đa 500 ký tự.")
        @Pattern(regexp = "^https?://\\S+$", message = "Đường dẫn trailer phải bắt đầu bằng http:// hoặc https://.")
        String trailerUrl,

        MovieStatus status
) {
}
